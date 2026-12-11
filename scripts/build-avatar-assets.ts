import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'
import { NodeIO, type Animation, type Document, type Node } from '@gltf-transform/core'
import { dedup, prune, resample } from '@gltf-transform/functions'
import { MeshoptEncoder } from 'meshoptimizer'
import { Color } from 'three'
import { KEPT_ANIMATIONS, REFERENCE_CHARACTER, sourceParts, type Gender, type MaterialRole, type SourcePart } from './avatar-assets/partTable.ts'
import { applyReferenceRestPose, restPoseOf, retargetPrimitives, type RestPose } from './avatar-assets/retarget.ts'

const OUTPUT_DIRECTORY = 'public/avatar'
const MANIFEST_FILE = 'src/character/avatarManifest.json'
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder })

interface ManifestMaterial {
  role: MaterialRole
  color?: string
}

function sourcePath(gender: Gender, character: string) {
  return `assets/characters/${gender}/Individual Characters/glTF/${character}.gltf`
}

function findMeshNode(document: Document, meshSuffix: string) {
  const candidates = document
    .getRoot()
    .listNodes()
    .filter((node) => node.getMesh() && (node.getName() === meshSuffix || node.getName().endsWith(`_${meshSuffix}`)))
  if (candidates.length !== 1) throw new Error(`Expected one ${meshSuffix} mesh, found ${candidates.length}`)
  return candidates[0]
}

function removeOtherMeshes(document: Document, keptMeshNode: Node) {
  document
    .getRoot()
    .listNodes()
    .filter((node) => node.getMesh() && node !== keptMeshNode)
    .forEach((node) => node.dispose())
}

function disposeAnimation(animation: Animation) {
  animation.listChannels().forEach((channel) => channel.dispose())
  animation.listSamplers().forEach((sampler) => sampler.dispose())
  animation.dispose()
}

function removeAnimationsExcept(document: Document, keptNames: string[]) {
  document
    .getRoot()
    .listAnimations()
    .filter((animation) => !keptNames.includes(animation.getName()))
    .forEach(disposeAnimation)
}

function dropUnusedAttributes(meshNode: Node) {
  meshNode
    .getMesh()!
    .listPrimitives()
    .forEach((primitive) => {
      primitive.setAttribute('TEXCOORD_0', null)
      primitive.setAttribute('COLOR_0', null)
    })
}

function manifestMaterials(part: SourcePart, meshNode: Node) {
  const materials: Record<string, ManifestMaterial> = {}
  meshNode
    .getMesh()!
    .listPrimitives()
    .forEach((primitive) => {
      const material = primitive.getMaterial()!
      const role = part.roles[material.getName()]
      if (!role) throw new Error(`${part.id}: material ${material.getName()} has no role`)
      const [red, green, blue] = material.getBaseColorFactor()
      materials[material.getName()] = role === 'fixed' ? { role, color: `#${new Color().setRGB(red, green, blue).getHexString()}` } : { role }
    })
  const unusedRoles = Object.keys(part.roles).filter((name) => !(name in materials))
  if (unusedRoles.length > 0) throw new Error(`${part.id}: roles for missing materials ${unusedRoles.join(', ')}`)
  return materials
}

async function writeCompacted(document: Document, fileName: string) {
  await MeshoptEncoder.ready
  await document.transform(resample(), prune(), dedup())
  document.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.FILTER })
  await io.write(`${OUTPUT_DIRECTORY}/${fileName}`, document)
}

function exclusiveGender(part: SourcePart) {
  if (part.slot === 'head' || part.gender === 'women') return { onlyFor: part.gender }
  return {}
}

async function buildPart(part: SourcePart, reference: RestPose) {
  const document = await io.read(sourcePath(part.gender, part.character))
  const meshNode = findMeshNode(document, part.meshSuffix)
  removeOtherMeshes(document, meshNode)
  removeAnimationsExcept(document, [])
  dropUnusedAttributes(meshNode)
  const materials = manifestMaterials(part, meshNode)
  if (part.gender !== REFERENCE_CHARACTER.gender) retargetPrimitives(document, reference, [meshNode])
  applyReferenceRestPose(document, reference)
  const file = `${part.id}.glb`
  await writeCompacted(document, file)
  return { id: part.id, label: part.label, file, materials, ...exclusiveGender(part), ...(part.npcOnly ? { npcOnly: true } : {}) }
}

async function buildAnimations() {
  const document = await io.read(sourcePath(REFERENCE_CHARACTER.gender, REFERENCE_CHARACTER.character))
  const anchorMeshNode = findMeshNode(document, 'Feet')
  removeOtherMeshes(document, anchorMeshNode)
  removeAnimationsExcept(document, KEPT_ANIMATIONS)
  dropUnusedAttributes(anchorMeshNode)
  await writeCompacted(document, 'animations.glb')
}

async function main() {
  rmSync(OUTPUT_DIRECTORY, { recursive: true, force: true })
  mkdirSync(OUTPUT_DIRECTORY, { recursive: true })
  const reference = restPoseOf(await io.read(sourcePath(REFERENCE_CHARACTER.gender, REFERENCE_CHARACTER.character)))
  const slots: Record<string, unknown[]> = { head: [], top: [], bottom: [], shoes: [] }
  for (const part of sourceParts) slots[part.slot].push(await buildPart(part, reference))
  await buildAnimations()
  writeFileSync(MANIFEST_FILE, `${JSON.stringify({ animations: 'animations.glb', slots }, null, 2)}\n`)
}

await main()
