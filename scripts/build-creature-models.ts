import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { NodeIO, type Document } from '@gltf-transform/core'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { dedup, prune, resample } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { Color, Float32BufferAttribute, MeshStandardMaterial, SkinnedMesh, type Group, type Material } from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js'

const OUTPUT_DIRECTORY = 'public/creatures'
const FARM_ANIMALS = 'assets/packs/farm-animals/FBX'

interface CreatureSource {
  name: string
  file: string
  keptClips: string[]
}

const sources: CreatureSource[] = [{ name: 'zebra', file: `${FARM_ANIMALS}/Zebra.fbx`, keptClips: ['Idle', 'Walk', 'Run'] }]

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

async function exportedDocument(source: CreatureSource) {
  const group = readFbx(source.file)
  singleMaterialMeshes(group)
  group.animations.forEach((clip) => (clip.name = clipName(clip.name)))
  const animations = group.animations.filter((clip) => source.keptClips.includes(clip.name))
  const missing = source.keptClips.filter((name) => !animations.some((clip) => clip.name === name))
  if (missing.length > 0) throw new Error(`${source.name} is missing clips ${missing.join(', ')}`)
  const glb = (await new GLTFExporter().parseAsync(group, { binary: true, animations })) as ArrayBuffer
  return io.readBinary(new Uint8Array(glb))
}

async function compressed(document: Document) {
  await document.transform(resample(), dedup(), prune())
  document.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE })
  return document
}

async function buildCreatureModels() {
  provideBrowserGlobalsForExporter()
  await MeshoptEncoder.ready
  mkdirSync(OUTPUT_DIRECTORY, { recursive: true })
  for (const source of sources) {
    const document = await compressed(await exportedDocument(source))
    const output = `${OUTPUT_DIRECTORY}/${source.name}.glb`
    writeFileSync(output, await io.writeBinary(document))
    console.log(output, document.getRoot().listAnimations().map((animation) => animation.getName()).join(', '))
  }
}

await buildCreatureModels()
