import type { AnimationClip, Group } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

export type CreatureModelName = 'zebra'

export interface CreatureModel {
  scene: Group
  clips: Map<string, AnimationClip>
}

export type ReadCreatureFile = (fileName: string) => Promise<ArrayBuffer>

const MODEL_NAMES: CreatureModelName[] = ['zebra']
const CREATURE_URL_PREFIX = `${import.meta.env.BASE_URL}creatures/`
const loadedModels = new Map<CreatureModelName, CreatureModel>()

async function fetchCreatureFile(fileName: string) {
  const response = await fetch(`${CREATURE_URL_PREFIX}${fileName}`)
  if (!response.ok) throw new Error(`Could not load creature model ${fileName}`)
  return response.arrayBuffer()
}

async function loadModel(loader: GLTFLoader, readFile: ReadCreatureFile, name: CreatureModelName) {
  const gltf = await loader.parseAsync(await readFile(`${name}.glb`), '')
  loadedModels.set(name, { scene: gltf.scene, clips: new Map(gltf.animations.map((clip) => [clip.name, clip])) })
}

export async function loadCreatureModels(readFile: ReadCreatureFile = fetchCreatureFile) {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  await Promise.all(MODEL_NAMES.map((name) => loadModel(loader, readFile, name)))
}

export function creatureModel(name: CreatureModelName) {
  const model = loadedModels.get(name)
  if (!model) throw new Error(`Creature model ${name} is not loaded yet`)
  return model
}
