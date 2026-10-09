import { createSeededRandom, type SeededRandom } from '../../world/seededRandom'
import type { LocalPoint, LocalPolygon } from '../worldData'
import { boundingBox, isInsidePolygon, polygonArea } from './localGeometry'

const ATTEMPTS_PER_POINT = 8

function isFarFromAll(point: LocalPoint, others: LocalPoint[], minimumSpacing: number) {
  if (minimumSpacing === 0) return true
  return others.every((other) => Math.hypot(point[0] - other[0], point[1] - other[1]) >= minimumSpacing)
}

function scatterInPolygon(polygon: LocalPolygon, pointsPerSquareMetre: number, minimumSpacing: number, random: SeededRandom, accepted: LocalPoint[]) {
  const box = boundingBox(polygon[0])
  const wantedCount = Math.round(polygonArea(polygon) * pointsPerSquareMetre)
  const maximumAttempts = wantedCount * ATTEMPTS_PER_POINT
  let placedCount = 0
  for (let attempt = 0; attempt < maximumAttempts && placedCount < wantedCount; attempt++) {
    const point: LocalPoint = [random.range(box.minimumEast, box.maximumEast), random.range(box.minimumNorth, box.maximumNorth)]
    if (!isInsidePolygon(point, polygon)) continue
    if (!isFarFromAll(point, accepted, minimumSpacing)) continue
    accepted.push(point)
    placedCount++
  }
}

export function scatterInAreas(areas: LocalPolygon[], options: { seed: number; pointsPerSquareMetre: number; minimumSpacingMetres: number }) {
  const random = createSeededRandom(options.seed)
  const accepted: LocalPoint[] = []
  for (const area of areas) scatterInPolygon(area, options.pointsPerSquareMetre, options.minimumSpacingMetres, random, accepted)
  return accepted
}
