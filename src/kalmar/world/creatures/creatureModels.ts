import { SRGBColorSpace, TextureLoader, type AnimationClip, type Group, type Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

export type CreatureModelName = 'zebra' | 'tiger'

export interface CreatureModel {
  scene: Group
  clips: Map<string, AnimationClip>
  coat: Texture | null
}

export type ReadCreatureFile = (fileName: string) => Promise<ArrayBuffer>
export type LoadCoatTexture = (fileName: string) => Promise<Texture | null>

const COAT_FILES: Record<CreatureModelName, string | null> = { zebra: null, tiger: 'tiger-coat.png' }
const CREATURE_URL_PREFIX = `${import.meta.env.BASE_URL}creatures/`
const loadedModels = new Map<CreatureModelName, CreatureModel>()

async function fetchCreatureFile(fileName: string) {
  const response = await fetch(`${CREATURE_URL_PREFIX}${fileName}`)
  if (!response.ok) throw new Error(`Could not load creature model ${fileName}`)
  return response.arrayBuffer()
}

async function fetchCoatTexture(fileName: string) {
  const texture = await new TextureLoader().loadAsync(`${CREATURE_URL_PREFIX}${fileName}`)
  texture.colorSpace = SRGBColorSpace
  texture.flipY = false
  return texture
}

async function loadCoat(loadCoatTexture: LoadCoatTexture, name: CreatureModelName) {
  const fileName = COAT_FILES[name]
  if (!fileName) return null
  return loadCoatTexture(fileName)
}

async function loadModel(loader: GLTFLoader, readFile: ReadCreatureFile, loadCoatTexture: LoadCoatTexture, name: CreatureModelName) {
  const [gltf, coat] = await Promise.all([loader.parseAsync(await readFile(`${name}.glb`), ''), loadCoat(loadCoatTexture, name)])
  loadedModels.set(name, { scene: gltf.scene, clips: new Map(gltf.animations.map((clip) => [clip.name, clip])), coat })
}

export async function loadCreatureModels(readFile: ReadCreatureFile = fetchCreatureFile, loadCoatTexture: LoadCoatTexture = fetchCoatTexture) {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const names = Object.keys(COAT_FILES) as CreatureModelName[]
  await Promise.all(names.map((name) => loadModel(loader, readFile, loadCoatTexture, name)))
}

export function creatureModel(name: CreatureModelName) {
  const model = loadedModels.get(name)
  if (!model) throw new Error(`Creature model ${name} is not loaded yet`)
  return model
}
