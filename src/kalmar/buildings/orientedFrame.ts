import type { UnitPoint } from '../sphericalGeometry'

export interface OrientedFrame {
  centre: UnitPoint
  alongAxis: UnitPoint
  acrossAxis: UnitPoint
  halfLength: number
  halfWidth: number
}

export function leftPerpendicular(axis: UnitPoint): UnitPoint {
  return [-axis[1], axis[0]]
}

function frameAlongDirection(points: UnitPoint[], direction: UnitPoint): OrientedFrame {
  const acrossAxis = leftPerpendicular(direction)
  const alongValues = points.map((point) => point[0] * direction[0] + point[1] * direction[1])
  const acrossValues = points.map((point) => point[0] * acrossAxis[0] + point[1] * acrossAxis[1])
  const [minAlong, maxAlong] = [Math.min(...alongValues), Math.max(...alongValues)]
  const [minAcross, maxAcross] = [Math.min(...acrossValues), Math.max(...acrossValues)]
  const centreAlong = (minAlong + maxAlong) / 2
  const centreAcross = (minAcross + maxAcross) / 2
  return {
    centre: [direction[0] * centreAlong + acrossAxis[0] * centreAcross, direction[1] * centreAlong + acrossAxis[1] * centreAcross],
    alongAxis: direction,
    acrossAxis,
    halfLength: (maxAlong - minAlong) / 2,
    halfWidth: (maxAcross - minAcross) / 2,
  }
}

function edgeDirections(points: UnitPoint[]) {
  return points.flatMap((start, index): UnitPoint[] => {
    const end = points[(index + 1) % points.length]
    const length = Math.hypot(end[0] - start[0], end[1] - start[1])
    if (length < 1e-6) return []
    return [[(end[0] - start[0]) / length, (end[1] - start[1]) / length]]
  })
}

export function orientedFrame(points: UnitPoint[]): OrientedFrame {
  const candidates = edgeDirections(points).map((direction) => frameAlongDirection(points, direction))
  const tightest = candidates.reduce((best, candidate) =>
    candidate.halfLength * candidate.halfWidth < best.halfLength * best.halfWidth ? candidate : best,
  )
  if (tightest.halfLength >= tightest.halfWidth) return tightest
  return frameAlongDirection(points, tightest.acrossAxis)
}

export function pointInFrame(frame: OrientedFrame, point: UnitPoint): UnitPoint {
  const offsetEast = point[0] - frame.centre[0]
  const offsetNorth = point[1] - frame.centre[1]
  return [
    offsetEast * frame.alongAxis[0] + offsetNorth * frame.alongAxis[1],
    offsetEast * frame.acrossAxis[0] + offsetNorth * frame.acrossAxis[1],
  ]
}

export function pointFromFrame(frame: OrientedFrame, along: number, across: number): UnitPoint {
  return [
    frame.centre[0] + frame.alongAxis[0] * along + frame.acrossAxis[0] * across,
    frame.centre[1] + frame.alongAxis[1] * along + frame.acrossAxis[1] * across,
  ]
}

export function subFrame(frame: OrientedFrame, centre: UnitPoint, halfSize: UnitPoint): OrientedFrame {
  return { ...frame, centre: pointFromFrame(frame, centre[0], centre[1]), halfLength: halfSize[0], halfWidth: halfSize[1] }
}

export function rectangleRing(frame: OrientedFrame): UnitPoint[] {
  return [
    pointFromFrame(frame, -frame.halfLength, -frame.halfWidth),
    pointFromFrame(frame, frame.halfLength, -frame.halfWidth),
    pointFromFrame(frame, frame.halfLength, frame.halfWidth),
    pointFromFrame(frame, -frame.halfLength, frame.halfWidth),
  ]
}

export function circleRing(centre: UnitPoint, radius: number, segmentCount: number, startAngle: number): UnitPoint[] {
  return Array.from({ length: segmentCount }, (_, step): UnitPoint => {
    const angle = startAngle + (step / segmentCount) * Math.PI * 2
    return [centre[0] + Math.cos(angle) * radius, centre[1] + Math.sin(angle) * radius]
  })
}

export function ringCentroid(ring: UnitPoint[]): UnitPoint {
  const sum = ring.reduce((total, point): UnitPoint => [total[0] + point[0], total[1] + point[1]], [0, 0])
  return [sum[0] / ring.length, sum[1] / ring.length]
}

function rightNormal(from: UnitPoint, to: UnitPoint): UnitPoint {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1
  return [(to[1] - from[1]) / length, -(to[0] - from[0]) / length]
}

export function outsetRing(ring: UnitPoint[], distance: number): UnitPoint[] {
  return ring.map((point, index) => {
    const previous = ring[(index + ring.length - 1) % ring.length]
    const next = ring[(index + 1) % ring.length]
    const incoming = rightNormal(previous, point)
    const outgoing = rightNormal(point, next)
    const alignment = incoming[0] * outgoing[0] + incoming[1] * outgoing[1]
    const scale = distance / Math.max(0.35, 1 + alignment)
    return [point[0] + (incoming[0] + outgoing[0]) * scale, point[1] + (incoming[1] + outgoing[1]) * scale]
  })
}

export function reversedRing(ring: UnitPoint[]) {
  return [...ring].reverse()
}

export function withoutNearDuplicates(ring: UnitPoint[], minimumDistance: number) {
  const kept = ring.filter((point, index) => {
    const previous = ring[(index + ring.length - 1) % ring.length]
    return Math.hypot(point[0] - previous[0], point[1] - previous[1]) >= minimumDistance
  })
  if (kept.length < 3) return ring
  return kept
}
