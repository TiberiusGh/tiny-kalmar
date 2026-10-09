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

export function distanceToSegment(point: LocalPoint, start: LocalPoint, end: LocalPoint) {
  const deltaEast = end[0] - start[0]
  const deltaNorth = end[1] - start[1]
  const lengthSquared = deltaEast * deltaEast + deltaNorth * deltaNorth
  if (lengthSquared === 0) return Math.hypot(point[0] - start[0], point[1] - start[1])
  const fraction = ((point[0] - start[0]) * deltaEast + (point[1] - start[1]) * deltaNorth) / lengthSquared
  const clampedFraction = Math.min(1, Math.max(0, fraction))
  return Math.hypot(point[0] - (start[0] + deltaEast * clampedFraction), point[1] - (start[1] + deltaNorth * clampedFraction))
}

function isOutsideBox(point: LocalPoint, box: ReturnType<typeof boundingBox>) {
  return point[0] < box.minimumEast || point[0] > box.maximumEast || point[1] < box.minimumNorth || point[1] > box.maximumNorth
}

export function createPolygonSet(polygons: LocalPolygon[]) {
  const boxedPolygons = polygons.map(([outer, ...holes]) => ({
    outer,
    outerBox: boundingBox(outer),
    holes: holes.map((hole) => ({ hole, box: boundingBox(hole) })),
  }))
  return {
    contains(point: LocalPoint) {
      return boxedPolygons.some(({ outer, outerBox, holes }) => {
        if (isOutsideBox(point, outerBox)) return false
        if (!isInsideRing(point, outer)) return false
        return !holes.some(({ hole, box }) => !isOutsideBox(point, box) && isInsideRing(point, hole))
      })
    },
  }
}
