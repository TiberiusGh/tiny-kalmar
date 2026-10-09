import { Color, CylinderGeometry, IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { paintedGeometry, pick, stableRandom } from '../meshParts'
import { LAND_TOP_RADIUS, localToDirection } from '../projection'
import type { LocalPoint } from '../worldData'

const TRUNK_COLOR = new Color('#7a5a3c')
export const LEAF_COLORS = [new Color('#7fc864'), new Color('#93d36e'), new Color('#6dba5c')]
export const BLOSSOM_COLOR = new Color('#e9a3b5')
const AUTUMN_COLOR = new Color('#e0b24a')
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

function flatShaded(geometry: IcosahedronGeometry | CylinderGeometry) {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry
  nonIndexed.deleteAttribute('uv')
  return nonIndexed
}

export function treeGeometries(point: LocalPoint, seed: number, groundRadius = LAND_TOP_RADIUS) {
  return treeGeometriesAtDirection(localToDirection(point), seed, groundRadius)
}

export function treeGeometriesAtDirection(direction: Vector3, seed: number, groundRadius: number, crownColor = leafColor(seed)) {
  const placement = placementAt(direction, groundRadius, seed)
  const trunk = flatShaded(new CylinderGeometry(0.1, 0.15, 1.9, 6)).translate(0, 0.95, 0)
  const lowerCrown = flatShaded(new IcosahedronGeometry(0.78, 1)).translate(0, 2.35, 0)
  const upperCrown = flatShaded(new IcosahedronGeometry(0.5, 1)).translate(0.12, 2.9, 0.08)
  return {
    trunk: paintedGeometry(trunk.applyMatrix4(placement), TRUNK_COLOR),
    crowns: [paintedGeometry(lowerCrown.applyMatrix4(placement), crownColor), paintedGeometry(upperCrown.applyMatrix4(placement), crownColor)],
  }
}
