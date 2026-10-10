import { Color, Matrix4, Quaternion, Vector3 } from 'three'
import { pick, stableRandom } from '../meshParts'
import { bushParts, birchTree, broadleafTree, pineTree, speciesFor, spruceTree } from './treeSpecies'

export const LEAF_COLORS = [new Color('#7fc864'), new Color('#93d36e'), new Color('#6dba5c')]
export const BLOSSOM_COLOR = new Color('#e9a3b5')
const AUTUMN_COLOR = new Color('#e0b24a')
const BUSH_COLORS = [new Color('#5fae5a'), new Color('#6fbb5e'), new Color('#4f9b55')]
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

function treeShape(seed: number, crownColor: Color) {
  if (!LEAF_COLORS.includes(crownColor)) return broadleafTree(seed, crownColor)
  const species = speciesFor(seed)
  if (species === 'birch') return birchTree(seed, crownColor)
  if (species === 'spruce') return spruceTree(seed)
  if (species === 'pine') return pineTree(seed)
  return broadleafTree(seed, crownColor)
}

export function treeGeometriesAtDirection(direction: Vector3, seed: number, groundRadius: number, crownColor = leafColor(seed)) {
  const placement = placementAt(direction, groundRadius, seed)
  const { trunk, crowns } = treeShape(seed, crownColor)
  return { trunk: trunk.applyMatrix4(placement), crowns: crowns.map((crown) => crown.applyMatrix4(placement)) }
}

export function bushGeometriesAtDirection(direction: Vector3, seed: number, groundRadius: number) {
  const placement = placementAt(direction, groundRadius, seed)
  const { trunk, crowns } = bushParts(seed, pick(BUSH_COLORS, seed * 2.3))
  return { trunk: trunk.applyMatrix4(placement), crowns: crowns.map((crown) => crown.applyMatrix4(placement)) }
}
