import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import { SEA_RADIUS, localToUnits, unitsToDirection, unitsToLocal } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import { kalmarWorld } from '../worldData'
import { isWaterAt } from './terrain'

const QUAY_REACH_UNITS = 2.2
const STREET_ENDING_KINDS = ['secondary', 'tertiary', 'residential', 'unclassified', 'pedestrian', 'living_street', 'service']
const WATERLINE_RADIUS = SEA_RADIUS + 0.25
const MAX_SEGMENT_LENGTH = 2
const WATER_PROBE_UNITS = 0.25

const QUAY_LOWER_COLOR = new Color('#8d887e')
const QUAY_UPPER_COLOR = new Color('#bdb6a6')
const SHORE_LOWER_COLOR = new Color('#d6bf88')
const SHORE_UPPER_COLOR = new Color('#e4d2a2')

function streetEndings() {
  return kalmarWorld.roads
    .filter((road) => !road.bridge && STREET_ENDING_KINDS.includes(road.kind))
    .flatMap((road) => [road.points[0], road.points[road.points.length - 1]])
    .map((point) => localToUnits(point))
}

function isNearAny(point: UnitPoint, others: UnitPoint[], reach: number) {
  return others.some((other) => Math.hypot(point[0] - other[0], point[1] - other[1]) < reach)
}

function pointOnSphere(point: UnitPoint, radius: number) {
  return unitsToDirection(point[0], point[1]).multiplyScalar(radius)
}

function subdividedPieces(start: UnitPoint, end: UnitPoint): [UnitPoint, UnitPoint][] {
  const pieceCount = Math.max(1, Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) / MAX_SEGMENT_LENGTH))
  const pointAt = (step: number): UnitPoint => [start[0] + ((end[0] - start[0]) * step) / pieceCount, start[1] + ((end[1] - start[1]) * step) / pieceCount]
  return Array.from({ length: pieceCount }, (_, step) => [pointAt(step), pointAt(step + 1)])
}

function facesWater(start: UnitPoint, end: UnitPoint) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]) || 1
  const normal: UnitPoint = [(-(end[1] - start[1]) / length) * WATER_PROBE_UNITS, ((end[0] - start[0]) / length) * WATER_PROBE_UNITS]
  const middle: UnitPoint = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
  return [1, -1].some((side) => isWaterAt(unitsToLocal(middle[0] + normal[0] * side, middle[1] + normal[1] * side)))
}

function pushQuad(positions: number[], colors: number[], corners: Vector3[], color: Color) {
  const [bottomStart, bottomEnd, topEnd, topStart] = corners
  for (const vertex of [bottomStart, bottomEnd, topEnd, bottomStart, topEnd, topStart]) {
    positions.push(vertex.x, vertex.y, vertex.z)
    colors.push(color.r, color.g, color.b)
  }
}

export function shoreGeometry(ring: UnitPoint[], bottomRadius: number, topRadius: number) {
  const endings = streetEndings()
  const positions: number[] = []
  const colors: number[] = []
  for (let index = 0; index < ring.length; index++) {
    const pieces = subdividedPieces(ring[index], ring[(index + 1) % ring.length])
    for (const [start, end] of pieces) {
      if (!facesWater(start, end)) continue
      const middle: UnitPoint = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
      const isQuay = isNearAny(middle, endings, QUAY_REACH_UNITS)
      const lowerColor = isQuay ? QUAY_LOWER_COLOR : SHORE_LOWER_COLOR
      const upperColor = isQuay ? QUAY_UPPER_COLOR : SHORE_UPPER_COLOR
      const radii = [bottomRadius, WATERLINE_RADIUS, topRadius]
      const corners = (lower: number) => [
        pointOnSphere(start, radii[lower]),
        pointOnSphere(end, radii[lower]),
        pointOnSphere(end, radii[lower + 1]),
        pointOnSphere(start, radii[lower + 1]),
      ]
      pushQuad(positions, colors, corners(0), lowerColor)
      pushQuad(positions, colors, corners(1), upperColor)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}
