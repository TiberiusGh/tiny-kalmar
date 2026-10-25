import { Color, Matrix4, Quaternion, Vector3 } from 'three'
import { pick, stableRandom } from '../meshParts'
import { natureCrowns, natureTrunk, type NatureModelName } from './natureModels'
import { BIRCH_LEAF_COLOR, bushParts, PINE_NEEDLE_COLORS, speciesFor, SPRUCE_COLORS } from './treeSpecies'

export const LEAF_COLORS = [new Color('#7fc864'), new Color('#93d36e'), new Color('#6dba5c')]
export const BLOSSOM_COLOR = new Color('#e9a3b5')
const AUTUMN_COLOR = new Color('#e0b24a')
const BUSH_COLORS = [new Color('#5fae5a'), new Color('#6fbb5e'), new Color('#4f9b55')]
const BROADLEAF_MODELS: NatureModelName[] = ['CommonTree_1', 'CommonTree_2', 'CommonTree_3', 'CommonTree_4', 'CommonTree_5']
const SPRUCE_MODELS: NatureModelName[] = ['Pine_1', 'Pine_2', 'Pine_3', 'Pine_4', 'Pine_5']
const PINE_MODELS: NatureModelName[] = ['TwistedTree_1', 'TwistedTree_2', 'TwistedTree_3']
const BUSH_MODELS: NatureModelName[] = ['Bush_Common', 'Bush_Common', 'Bush_Common_Flowers']
const BROADLEAF_HEIGHT = 3.1
const SPRUCE_HEIGHT = 3.7
const PINE_HEIGHT = 3.3
const BIRCH_HEIGHT = 3.3
const BIRCH_LEAF_SHARE = 0.55
const BUSH_HEIGHT = 0.6
const BLOSSOM_CHANCE = 0.06
const AUTUMN_CHANCE = 0.05

function leafColor(seed: number) {
  const roll = stableRandom(seed * 3.7)
  if (roll < BLOSSOM_CHANCE) return BLOSSOM_COLOR
  if (roll < BLOSSOM_CHANCE + AUTUMN_CHANCE) return AUTUMN_COLOR
  return pick(LEAF_COLORS, seed * 1.9)
}

function placementAt(up: Vector3, groundRadius: number, seed: number) {
  const position = up.clone().multiplyScalar(groundRadius)
  const lean = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), up)
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), stableRandom(seed * 5.3) * Math.PI * 2)
  const scale = 0.75 + stableRandom(seed) * 0.4
  return new Matrix4().compose(position, lean.multiply(turn), new Vector3(scale, scale, scale))
}

function kitTree(models: NatureModelName[], seed: number, height: number, leafColor: Color) {
  const model = pick(models, seed * 4.1)
  return { trunk: natureTrunk(model, height), crowns: natureCrowns(model, height, leafColor) }
}

function treeShape(seed: number, crownColor: Color) {
  if (!LEAF_COLORS.includes(crownColor)) return kitTree(BROADLEAF_MODELS, seed, BROADLEAF_HEIGHT, crownColor)
  const species = speciesFor(seed)
  if (species === 'spruce') return kitTree(SPRUCE_MODELS, seed, SPRUCE_HEIGHT, pick(SPRUCE_COLORS, seed * 6.7))
  if (species === 'pine') return kitTree(PINE_MODELS, seed, PINE_HEIGHT, pick(PINE_NEEDLE_COLORS, seed * 2.2))
  if (species === 'birch') return kitTree(BROADLEAF_MODELS, seed, BIRCH_HEIGHT, crownColor.clone().lerp(BIRCH_LEAF_COLOR, BIRCH_LEAF_SHARE))
  return kitTree(BROADLEAF_MODELS, seed, BROADLEAF_HEIGHT, crownColor)
}

export function treeGeometriesAtDirection(direction: Vector3, seed: number, groundRadius: number, crownColor = leafColor(seed)) {
  const placement = placementAt(direction, groundRadius, seed)
  const { trunk, crowns } = treeShape(seed, crownColor)
  return { trunk: trunk.applyMatrix4(placement), crowns: crowns.map((crown) => crown.applyMatrix4(placement)) }
}

export function bushGeometriesAtDirection(direction: Vector3, seed: number, groundRadius: number) {
  const placement = placementAt(direction, groundRadius, seed)
  const { trunk } = bushParts(seed, pick(BUSH_COLORS, seed * 2.3))
  const crowns = natureCrowns(pick(BUSH_MODELS, seed * 3.9), BUSH_HEIGHT, pick(BUSH_COLORS, seed * 2.3))
  return { trunk: trunk.applyMatrix4(placement), crowns: crowns.map((crown) => crown.applyMatrix4(placement)) }
}
