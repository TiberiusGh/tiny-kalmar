import { BufferGeometry, Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { paintedGeometry } from '../meshParts'

const UP = new Vector3(0, 1, 0)
const ICOSAHEDRON_VERTEX = new Vector3(0, 1, (1 + Math.sqrt(5)) / 2).normalize()
const POLE_UPRIGHT = new Quaternion().setFromUnitVectors(ICOSAHEDRON_VERTEX, UP)
const BRANCH_END_INSIDE_CLUSTER = 0.92
const LIGHT_LEAF_COLOR = new Color('#e8f7a6')
const SKIRT_NOTCH_DEPTH = 0.62
const SKIRT_NOTCH_LIFT = 0.22

export interface Cluster {
  centre: Vector3
  radius: number
  squash?: number
  spin?: number
  color: Color
}

function flatShaded(geometry: BufferGeometry) {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry
  nonIndexed.deleteAttribute('uv')
  return nonIndexed
}

export function lighter(color: Color, amount: number) {
  return color.clone().lerp(LIGHT_LEAF_COLOR, amount)
}

export function darker(color: Color, factor: number) {
  return color.clone().multiplyScalar(factor)
}

export function cluster({ centre, radius, squash = 0.85, spin = 0, color }: Cluster) {
  const geometry = flatShaded(new IcosahedronGeometry(radius, 0))
  geometry.applyQuaternion(POLE_UPRIGHT)
  geometry.scale(1, squash, 1)
  geometry.rotateY(spin)
  return paintedGeometry(geometry.translate(centre.x, centre.y, centre.z), color)
}

export function column(bottomRadius: number, topRadius: number, bottom: number, top: number, sides: number, color: Color, offset = new Vector3()) {
  const height = top - bottom
  const geometry = flatShaded(new CylinderGeometry(topRadius, bottomRadius, height, sides, 1, true))
  return paintedGeometry(geometry.translate(offset.x, bottom + height / 2 + offset.y, offset.z), color)
}

export function cone(radius: number, bottom: number, top: number, sides: number, spin: number, color: Color) {
  const height = top - bottom
  const geometry = flatShaded(new CylinderGeometry(0, radius, height, sides, 1, true))
  return paintedGeometry(geometry.rotateY(spin).translate(0, bottom + height / 2, 0), color)
}

export function skirt(radius: number, bottom: number, top: number, points: number, spin: number, color: Color) {
  const geometry = new ConeGeometry(radius, top - bottom, points * 2, 1, false)
  const positions = geometry.getAttribute('position')
  for (let index = 0; index < positions.count; index++) {
    const isRim = Math.abs(positions.getY(index) + (top - bottom) / 2) < 1e-6 && Math.hypot(positions.getX(index), positions.getZ(index)) > 1e-6
    if (!isRim) continue
    const angle = Math.atan2(positions.getZ(index), positions.getX(index))
    const notch = Math.round(((angle + Math.PI) / (Math.PI * 2)) * points * 2) % 2 === 1
    if (!notch) continue
    positions.setXYZ(
      index,
      positions.getX(index) * SKIRT_NOTCH_DEPTH,
      positions.getY(index) + (top - bottom) * SKIRT_NOTCH_LIFT,
      positions.getZ(index) * SKIRT_NOTCH_DEPTH,
    )
  }
  return paintedGeometry(
    flatShaded(geometry)
      .rotateY(spin)
      .translate(0, (bottom + top) / 2, 0),
    color,
  )
}

export function branchToCluster(start: Vector3, target: Cluster, startRadius: number, endRadius: number, color: Color) {
  const direction = target.centre.clone().sub(start).normalize()
  const end = target.centre.clone().addScaledVector(direction, -target.radius * BRANCH_END_INSIDE_CLUSTER)
  const length = start.distanceTo(end)
  const geometry = flatShaded(new CylinderGeometry(endRadius, startRadius, length, 4, 1, true))
  geometry.applyQuaternion(new Quaternion().setFromUnitVectors(UP, end.clone().sub(start).normalize()))
  const middle = start.clone().add(end).multiplyScalar(0.5)
  return paintedGeometry(geometry.translate(middle.x, middle.y, middle.z), color)
}

export function mergedParts(parts: BufferGeometry[]) {
  return mergeGeometries(parts)
}
