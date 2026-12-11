import { Color, Vector3 } from 'three'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { LocalSpace } from './propShapes'
import propModelData from './propModels.json'

export type PropModelName = keyof typeof propModelData

interface PropModel {
  vertices: number[]
  indices: number[]
  triangleColors: number[]
  palette: string[]
  seatHeight: number | null
}

const models = propModelData as Record<PropModelName, PropModel>
const paletteCache = new Map<PropModelName, Color[]>()

function paletteOf(name: PropModelName) {
  if (!paletteCache.has(name))
    paletteCache.set(
      name,
      models[name].palette.map((hex) => new Color(hex)),
    )
  return paletteCache.get(name)!
}

export function propSeatHeight(name: PropModelName) {
  const seatHeight = models[name].seatHeight
  if (seatHeight === null) throw new Error(`${name} has no seat`)
  return seatHeight
}

export function propHalfExtents(name: PropModelName, scale: number) {
  let halfLength = 0
  let halfWidth = 0
  const { vertices } = models[name]
  for (let index = 0; index < vertices.length; index += 3) {
    halfWidth = Math.max(halfWidth, Math.abs(vertices[index]))
    halfLength = Math.max(halfLength, Math.abs(vertices[index + 2]))
  }
  return { halfLength: halfLength * scale, halfWidth: halfWidth * scale }
}

export function addPropModel(structure: TriangleSoup, space: LocalSpace, name: PropModelName, scale: number) {
  const { vertices, indices, triangleColors } = models[name]
  const palette = paletteOf(name)
  const corners: Vector3[] = []
  for (let index = 0; index < vertices.length; index += 3)
    corners.push(space.position(vertices[index + 2] * scale, vertices[index] * scale, vertices[index + 1] * scale))
  for (let triangle = 0; triangle < triangleColors.length; triangle++) {
    structure.addTriangle(
      corners[indices[triangle * 3]],
      corners[indices[triangle * 3 + 1]],
      corners[indices[triangle * 3 + 2]],
      palette[triangleColors[triangle]],
    )
  }
}
