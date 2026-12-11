import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { NodeIO, type Document } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { dedup, prune, resample } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import sharp from 'sharp'
import { Color, Float32BufferAttribute, MeshStandardMaterial, SkinnedMesh, type Group, type Material } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'

const OUTPUT_DIRECTORY = 'public/creatures'
const FARM_ANIMALS = 'assets/packs/farm-animals/FBX'
const TIGER_FILE = 'assets/packs/tiger/scene.gltf'
const TOON_TEXTURE_SIZE = 512
const TOON_TEXTURE_COLORS = 5
const FUR_SMOOTHING_WINDOW = 7

interface CreatureSource {
  name: string
  read: () => Promise<Document>
}

const sources: CreatureSource[] = [
  { name: 'zebra', read: () => fbxDocument(`${FARM_ANIMALS}/Zebra.fbx`, ['Idle', 'Walk', 'Run']) },
  { name: 'tiger', read: tigerDocument },
]

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })

class NodeFileReader {
  result: ArrayBuffer | string | null = null
  onloadend: (() => void) | null = null

  readAsArrayBuffer(blob: Blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = buffer
      this.onloadend?.()
    })
  }

  readAsDataURL(blob: Blob) {
    blob.arrayBuffer().then((buffer) => {
      this.result = `data:application/octet-stream;base64,${Buffer.from(buffer).toString('base64')}`
      this.onloadend?.()
    })
  }
}

function provideBrowserGlobalsForExporter() {
  Object.assign(globalThis, { self: globalThis, window: globalThis, FileReader: NodeFileReader })
}

function readFbx(file: string) {
  const buffer = readFileSync(file)
  return new FBXLoader().parse(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer, '')
}

function materialColor(material: Material) {
  return (material as MeshStandardMaterial).color ?? new Color('#ffffff')
}

function bakeMaterialsIntoVertexColors(mesh: SkinnedMesh) {
  const materials = [mesh.material].flat()
  const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry
  const groups = geometry.groups.length > 0 ? geometry.groups : [{ start: 0, count: geometry.getAttribute('position').count, materialIndex: 0 }]
  const colors = new Float32Array(geometry.getAttribute('position').count * 3)
  for (const group of groups) {
    const color = materialColor(materials[group.materialIndex ?? 0])
    for (let vertex = group.start; vertex < group.start + group.count; vertex++) color.toArray(colors, vertex * 3)
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.clearGroups()
  mesh.geometry = geometry
  mesh.material = new MeshStandardMaterial({ vertexColors: true, name: 'coat' })
}

function singleMaterialMeshes(group: Group) {
  group.traverse((object) => {
    if (object instanceof SkinnedMesh) bakeMaterialsIntoVertexColors(object)
  })
}

function clipName(fbxName: string) {
  return fbxName.replace(/^Armature\|/, '')
}

async function fbxDocument(file: string, keptClips: string[]) {
  const group = readFbx(file)
  singleMaterialMeshes(group)
  group.animations.forEach((clip) => (clip.name = clipName(clip.name)))
  const animations = group.animations.filter((clip) => keptClips.includes(clip.name))
  const missing = keptClips.filter((name) => !animations.some((clip) => clip.name === name))
  if (missing.length > 0) throw new Error(`${file} is missing clips ${missing.join(', ')}`)
  const glb = (await new GLTFExporter().parseAsync(group, { binary: true, animations })) as ArrayBuffer
  return io.readBinary(new Uint8Array(glb))
}

async function toonTexture(image: Uint8Array) {
  const smoothed = await sharp(Buffer.from(image))
    .removeAlpha()
    .median(FUR_SMOOTHING_WINDOW)
    .modulate({ saturation: 1.35, brightness: 1.3 })
    .resize(TOON_TEXTURE_SIZE)
    .toBuffer()
  return new Uint8Array(await sharp(smoothed).png({ palette: true, colours: TOON_TEXTURE_COLORS, dither: 0 }).toBuffer())
}

function removeUnusedTextureCoordinates(document: Document) {
  for (const mesh of document.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      primitive
        .listSemantics()
        .filter((semantic) => semantic.startsWith('TEXCOORD_') && semantic !== 'TEXCOORD_0')
        .forEach((semantic) => primitive.setAttribute(semantic, null))
    }
  }
}

async function tigerDocument() {
  const document = await io.read(TIGER_FILE)
  const [coat] = document.getRoot().listTextures()
  writeFileSync(`${OUTPUT_DIRECTORY}/tiger-coat.png`, await toonTexture(coat.getImage()!))
  coat.dispose()
  for (const material of document.getRoot().listMaterials()) material.setAlphaMode('OPAQUE').setDoubleSided(false)
  removeUnusedTextureCoordinates(document)
  return document
}

async function compressed(document: Document) {
  await document.transform(resample(), dedup(), prune({ keepAttributes: true }))
  document.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
  return document
}

async function buildCreatureModels() {
  provideBrowserGlobalsForExporter()
  await MeshoptEncoder.ready
  mkdirSync(OUTPUT_DIRECTORY, { recursive: true })
  for (const source of sources) {
    const document = await compressed(await source.read())
    const output = `${OUTPUT_DIRECTORY}/${source.name}.glb`
    writeFileSync(output, await io.writeBinary(document))
    console.log(
      output,
      document
        .getRoot()
        .listAnimations()
        .map((animation) => animation.getName())
        .join(', '),
    )
  }
}

await buildCreatureModels()
