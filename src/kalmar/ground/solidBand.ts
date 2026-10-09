import { Color, Matrix4, Vector3 } from 'three'
import { paintedGeometry } from '../meshParts'
import { unitsToDirection } from '../projection'
import { capGeometry, wallGeometry, type UnitPoint } from '../sphericalGeometry'

export interface PolylineSample {
  point: UnitPoint
  forward: UnitPoint
}

function unitForward(from: UnitPoint, to: UnitPoint): UnitPoint {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
  return [(to[0] - from[0]) / length, (to[1] - from[1]) / length]
}

function offsetSide(line: UnitPoint[], distance: number): UnitPoint[] {
  return line.map((point, index): UnitPoint => {
    const previous = line[Math.max(0, index - 1)]
    const next = line[Math.min(line.length - 1, index + 1)]
    const forward = unitForward(previous, next)
    return [point[0] - forward[1] * distance, point[1] + forward[0] * distance]
  })
}

export function offsetPolyline(line: UnitPoint[], distance: number) {
  return offsetSide(line, distance)
}

function signedArea(ring: UnitPoint[]) {
  return ring.reduce((total, point, index) => {
    const next = ring[(index + 1) % ring.length]
    return total + point[0] * next[1] - next[0] * point[1]
  }, 0)
}

function bandOutline(line: UnitPoint[], thickness: number): UnitPoint[] {
  const ring = [...offsetSide(line, -thickness / 2), ...offsetSide(line, thickness / 2).reverse()]
  if (signedArea(ring) > 0) return ring
  return ring.reverse()
}

export function solidBand(
  line: UnitPoint[],
  options: { thickness: number; bottomRadius: number; topRadius: number; sideColor: Color; topColor: Color },
) {
  const outline = bandOutline(line, options.thickness)
  return [
    paintedGeometry(wallGeometry(outline, options.bottomRadius, options.topRadius, 2), options.sideColor),
    paintedGeometry(capGeometry(outline, [], options.topRadius, 2), options.topColor),
  ]
}

export function samplesAlong(line: UnitPoint[], spacing: number): PolylineSample[] {
  const samples: PolylineSample[] = []
  let distanceToNextSample = spacing / 2
  for (let index = 0; index < line.length - 1; index++) {
    const start = line[index]
    const end = line[index + 1]
    const segmentLength = Math.hypot(end[0] - start[0], end[1] - start[1])
    const forward = unitForward(start, end)
    let travelled = distanceToNextSample
    while (travelled <= segmentLength) {
      samples.push({ point: [start[0] + forward[0] * travelled, start[1] + forward[1] * travelled], forward })
      travelled += spacing
    }
    distanceToNextSample = travelled - segmentLength
  }
  return samples
}

export function surfacePlacement(point: UnitPoint, forward: UnitPoint, radius: number) {
  const up = unitsToDirection(point[0], point[1])
  const ahead = unitsToDirection(point[0] + forward[0] * 0.05, point[1] + forward[1] * 0.05)
  const tangent = ahead.sub(up)
  tangent.addScaledVector(up, -tangent.dot(up)).normalize()
  const right = new Vector3().crossVectors(tangent, up).normalize()
  const placement = new Matrix4().makeBasis(right, up, tangent.clone().negate())
  return placement.setPosition(up.multiplyScalar(radius))
}
