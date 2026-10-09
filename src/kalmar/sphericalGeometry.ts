import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2, Vector3 } from 'three'
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js'
import { localToUnits } from './projection'
import { surfaceDirection } from './surfaceMapping'
import type { LocalPoint, LocalPolygon } from './worldData'

export type UnitPoint = [number, number]

function spherePoint(point: UnitPoint, radius: number) {
  return surfaceDirection(point).multiplyScalar(radius)
}

function signedArea(ring: UnitPoint[]) {
  let total = 0
  for (let index = 0; index < ring.length; index++) {
    const next = ring[(index + 1) % ring.length]
    total += ring[index][0] * next[1] - next[0] * ring[index][1]
  }
  return total / 2
}

function withoutClosingPoint(ring: UnitPoint[]) {
  const first = ring[0]
  const last = ring[ring.length - 1]
  if (first[0] === last[0] && first[1] === last[1]) return ring.slice(0, -1)
  return ring
}

export function orientedRing(ring: UnitPoint[], counterClockwise: boolean) {
  const isCounterClockwise = signedArea(ring) > 0
  if (isCounterClockwise === counterClockwise) return ring
  return [...ring].reverse()
}

export function polygonToUnits(polygon: LocalPolygon) {
  const [outer, ...holes] = polygon.map((ring) => withoutClosingPoint(ring.map((point: LocalPoint) => localToUnits(point))))
  return { outer: orientedRing(outer, true), holes: holes.map((hole) => orientedRing(hole, false)) }
}

export function lineToUnits(points: LocalPoint[]) {
  return points.map((point) => localToUnits(point))
}

function facesUpward(geometry: BufferGeometry) {
  const positions = geometry.getAttribute('position')
  const vertexA = new Vector3()
  const vertexB = new Vector3()
  const vertexC = new Vector3()
  for (let triangleStart = 0; triangleStart < positions.count; triangleStart += 3) {
    vertexA.fromBufferAttribute(positions, triangleStart)
    vertexB.fromBufferAttribute(positions, triangleStart + 1)
    vertexC.fromBufferAttribute(positions, triangleStart + 2)
    const normal = vertexB.clone().sub(vertexA).cross(vertexC.clone().sub(vertexA))
    if (normal.dot(vertexA) >= 0) continue
    positions.setXYZ(triangleStart + 1, vertexC.x, vertexC.y, vertexC.z)
    positions.setXYZ(triangleStart + 2, vertexB.x, vertexB.y, vertexB.z)
  }
}

export function capGeometry(outer: UnitPoint[], holes: UnitPoint[][], radius: number, maxEdgeLength: number) {
  const contour = outer.map(([east, north]) => new Vector2(east, north))
  const holeContours = holes.map((hole) => hole.map(([east, north]) => new Vector2(east, north)))
  const triangles = ShapeUtils.triangulateShape(contour, holeContours)
  const allPoints = [...contour, ...holeContours.flat()]
  const flatPositions = triangles.flatMap((triangle) => triangle.flatMap((index) => [allPoints[index].x, allPoints[index].y, 0]))

  const flat = new BufferGeometry()
  flat.setAttribute('position', new Float32BufferAttribute(flatPositions, 3))
  const tessellated = new TessellateModifier(maxEdgeLength, 8).modify(flat)

  const positions = tessellated.getAttribute('position')
  const wrapped = new Float32Array(positions.count * 3)
  for (let index = 0; index < positions.count; index++) {
    spherePoint([positions.getX(index), positions.getY(index)], radius).toArray(wrapped, index * 3)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(wrapped, 3))
  facesUpward(geometry)
  geometry.computeVertexNormals()
  return geometry
}

function subdividedSegment(start: UnitPoint, end: UnitPoint, maxSegmentLength: number) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1])
  const segmentCount = Math.max(1, Math.ceil(length / maxSegmentLength))
  return Array.from({ length: segmentCount + 1 }, (_, step): UnitPoint => {
    const t = step / segmentCount
    return [start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t]
  })
}

export function wallGeometry(ring: UnitPoint[], bottomRadius: number, topRadius: number, maxSegmentLength: number) {
  const positions: number[] = []
  for (let index = 0; index < ring.length; index++) {
    const segment = subdividedSegment(ring[index], ring[(index + 1) % ring.length], maxSegmentLength)
    for (let step = 0; step < segment.length - 1; step++) {
      const bottomStart = spherePoint(segment[step], bottomRadius)
      const bottomEnd = spherePoint(segment[step + 1], bottomRadius)
      const topStart = spherePoint(segment[step], topRadius)
      const topEnd = spherePoint(segment[step + 1], topRadius)
      positions.push(...bottomStart.toArray(), ...bottomEnd.toArray(), ...topEnd.toArray())
      positions.push(...bottomStart.toArray(), ...topEnd.toArray(), ...topStart.toArray())
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}

function offsetPoint(point: UnitPoint, direction: UnitPoint, distance: number): UnitPoint {
  return [point[0] + direction[0] * distance, point[1] + direction[1] * distance]
}

function leftNormal(from: UnitPoint, to: UnitPoint): UnitPoint {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
  return [-(to[1] - from[1]) / length, (to[0] - from[0]) / length]
}

export function ribbonGeometry(line: UnitPoint[], width: number, radius: number, maxSegmentLength: number) {
  const halfWidth = width / 2
  const positions: number[] = []
  for (let index = 0; index < line.length - 1; index++) {
    const normal = leftNormal(line[index], line[index + 1])
    const segment = subdividedSegment(line[index], line[index + 1], maxSegmentLength)
    for (let step = 0; step < segment.length - 1; step++) {
      const leftStart = spherePoint(offsetPoint(segment[step], normal, halfWidth), radius)
      const rightStart = spherePoint(offsetPoint(segment[step], normal, -halfWidth), radius)
      const leftEnd = spherePoint(offsetPoint(segment[step + 1], normal, halfWidth), radius)
      const rightEnd = spherePoint(offsetPoint(segment[step + 1], normal, -halfWidth), radius)
      positions.push(...rightStart.toArray(), ...leftEnd.toArray(), ...leftStart.toArray())
      positions.push(...rightStart.toArray(), ...rightEnd.toArray(), ...leftEnd.toArray())
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  facesUpward(geometry)
  geometry.computeVertexNormals()
  return geometry
}

export function discGeometry(centre: UnitPoint, radiusUnits: number, sphereRadius: number, segmentCount: number) {
  const ring = Array.from({ length: segmentCount }, (_, step): UnitPoint => {
    const angle = (step / segmentCount) * Math.PI * 2
    return [centre[0] + Math.cos(angle) * radiusUnits, centre[1] + Math.sin(angle) * radiusUnits]
  })
  return capGeometry(ring, [], sphereRadius, radiusUnits)
}
