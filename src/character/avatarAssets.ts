import { AnimationClip, BufferGeometry, Group, Matrix4, SkinnedMesh, type Material } from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { PART_SLOTS, manifest, partsFor, type PartDefinition } from './avatarCatalog'

export interface PartMesh {
  geometry: BufferGeometry
  materialName: string
  bindMatrix: Matrix4
}

export interface AvatarAssets {
  rigTemplate: Group
  boneNames: string[]
  boneInverses: Matrix4[]
  clips: Map<string, AnimationClip>
  partMeshes: Map<string, PartMesh[]>
}

export type ReadAssetFile = (fileName: string) => Promise<ArrayBuffer>

const AVATAR_URL_PREFIX = `${import.meta.env.BASE_URL}avatar/`
const LIBRARY_ANIMATIONS_FILE = 'library-animations.json'
let loadedAssets: AvatarAssets | null = null

async function fetchAssetFile(fileName: string) {
  const response = await fetch(`${AVATAR_URL_PREFIX}${fileName}`)
  if (!response.ok) throw new Error(`Could not load avatar asset ${fileName}`)
  return response.arrayBuffer()
}

function createLoader() {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  return loader
}

function skinnedMeshesOf(scene: Group) {
  const meshes: SkinnedMesh[] = []
  scene.traverse((object) => {
    if (object instanceof SkinnedMesh) meshes.push(object)
  })
  return meshes
}

function smoothShaded(geometry: BufferGeometry): BufferGeometry {
  const smoothed = geometry.clone()
  smoothed.deleteAttribute('normal')
  const merged = mergeVertices(smoothed, 1e-4)
  merged.computeVertexNormals()
  return merged
}

function partMeshOf(mesh: SkinnedMesh): PartMesh {
  const material = mesh.material as Material
  return { geometry: smoothShaded(mesh.geometry), materialName: material.name, bindMatrix: mesh.bindMatrix.clone() }
}

async function loadPartMeshes(loader: GLTFLoader, readFile: ReadAssetFile, part: PartDefinition) {
  const gltf = await loader.parseAsync(await readFile(part.file), '')
  return skinnedMeshesOf(gltf.scene).map(partMeshOf)
}

async function loadLibraryClips(readFile: ReadAssetFile) {
  const json = JSON.parse(new TextDecoder().decode(await readFile(LIBRARY_ANIMATIONS_FILE)))
  return (json as Parameters<typeof AnimationClip.parse>[0][]).map((clipJson) => AnimationClip.parse(clipJson))
}

async function loadAnimationRig(loader: GLTFLoader, readFile: ReadAssetFile) {
  const [gltf, libraryClips] = await Promise.all([loader.parseAsync(await readFile(manifest.animations), ''), loadLibraryClips(readFile)])
  const anchor = skinnedMeshesOf(gltf.scene)[0]
  const clips = new Map([...gltf.animations, ...libraryClips].map((clip) => [clip.name, clip]))
  return { rigTemplate: gltf.scene, boneNames: anchor.skeleton.bones.map((bone) => bone.name), boneInverses: anchor.skeleton.boneInverses, clips }
}

export async function loadAvatarAssets(readFile: ReadAssetFile = fetchAssetFile) {
  const loader = createLoader()
  const rig = await loadAnimationRig(loader, readFile)
  const partMeshes = new Map<string, PartMesh[]>()
  const parts = PART_SLOTS.flatMap((slot) => partsFor(slot))
  await Promise.all(parts.map(async (part) => partMeshes.set(part.id, await loadPartMeshes(loader, readFile, part))))
  loadedAssets = { ...rig, partMeshes }
  return loadedAssets
}

export function avatarAssets() {
  if (!loadedAssets) throw new Error('Avatar assets are not loaded yet')
  return loadedAssets
}
