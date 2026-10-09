import type { LocalPoint, LocalPolygon, LocalRing } from '../worldData'

export function isInsideRing(point: LocalPoint, ring: LocalRing) {
  let inside = false
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const [currentX, currentY] = ring[index]
    const [previousX, previousY] = ring[previous]
    const crossesHorizontal = currentY > point[1] !== previousY > point[1]
    if (!crossesHorizontal) continue
    const crossingX = ((previousX - currentX) * (point[1] - currentY)) / (previousY - currentY) + currentX
    if (point[0] < crossingX) inside = !inside
  }
  return inside
}

export function isInsidePolygon(point: LocalPoint, polygon: LocalPolygon) {
  const [outer, ...holes] = polygon
  return isInsideRing(point, outer) && !holes.some((hole) => isInsideRing(point, hole))
}

export function ringArea(ring: LocalRing) {
  let total = 0
  for (let index = 0; index < ring.length; index++) {
    const next = ring[(index + 1) % ring.length]
    total += ring[index][0] * next[1] - next[0] * ring[index][1]
  }
  return Math.abs(total / 2)
}

export function polygonArea(polygon: LocalPolygon) {
  const [outer, ...holes] = polygon
  return ringArea(outer) - holes.reduce((total, hole) => total + ringArea(hole), 0)
}

export function boundingBox(ring: LocalRing) {
  const eastValues = ring.map((point) => point[0])
  const northValues = ring.map((point) => point[1])
  return {
    minimumEast: Math.min(...eastValues),
    maximumEast: Math.max(...eastValues),
    minimumNorth: Math.min(...northValues),
    maximumNorth: Math.max(...northValues),
  }
}
