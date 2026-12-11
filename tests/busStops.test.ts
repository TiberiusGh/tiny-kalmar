import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import type { UnitPoint } from '../src/kalmar/sphericalGeometry'
import { placementMapping } from '../src/kalmar/world/globe'
import type { SolidFootprint } from '../src/kalmar/world/solidFootprints'
import { failureReport, pocketsUnderTest, type BuiltPocket } from './support/worldFixture'

const MINIMUM_FACING_COSINE = 0.7
const SEAT_SEARCH_RADIUS = 0.6

function nearestPointOnSegment(point: UnitPoint, start: UnitPoint, end: UnitPoint): UnitPoint {
  const segment = [end[0] - start[0], end[1] - start[1]]
  const lengthSquared = segment[0] ** 2 + segment[1] ** 2
  const fraction = lengthSquared === 0 ? 0 : ((point[0] - start[0]) * segment[0] + (point[1] - start[1]) * segment[1]) / lengthSquared
  const clamped = Math.min(1, Math.max(0, fraction))
  return [start[0] + segment[0] * clamped, start[1] + segment[1] * clamped]
}

function nearestLanePoint(built: BuiltPocket, point: UnitPoint) {
  const candidates = built.parts.lanes.flatMap((lane) => lane.points.slice(1).map((end, index) => nearestPointOnSegment(point, lane.points[index], end)))
  const distanceTo = (candidate: UnitPoint) => Math.hypot(candidate[0] - point[0], candidate[1] - point[1])
  return candidates.reduce((nearest, candidate) => (distanceTo(candidate) < distanceTo(nearest) ? candidate : nearest))
}

function openSideFailure(built: BuiltPocket, stop: SolidFootprint) {
  const road = nearestLanePoint(built, stop.frame.centre)
  const towardRoad = [road[0] - stop.frame.centre[0], road[1] - stop.frame.centre[1]]
  const cosine = (towardRoad[0] * stop.frame.acrossAxis[0] + towardRoad[1] * stop.frame.acrossAxis[1]) / Math.hypot(towardRoad[0], towardRoad[1])
  if (cosine >= MINIMUM_FACING_COSINE) return []
  return [`${built.id} bus stop@${JSON.stringify(stop.frame.centre)} opens away from the nearest lane (cosine ${cosine.toFixed(2)})`]
}

function benchFailures(built: BuiltPocket, stop: SolidFootprint) {
  const mapping = placementMapping(built.pocket)
  const stopDirection = mapping.directionAt(stop.frame.centre)
  const roadDirection = mapping.directionAt(nearestLanePoint(built, stop.frame.centre))
  const benches = built.parts.seats.filter(
    (seat) => seat.position.distanceTo(stopDirection.clone().multiplyScalar(seat.position.length())) < SEAT_SEARCH_RADIUS,
  )
  if (benches.length === 0) return [`${built.id} bus stop@${JSON.stringify(stop.frame.centre)} has no bench to sit on`]
  const towardRoad = roadDirection.clone().sub(stopDirection).normalize()
  return benches
    .filter((seat) => new Vector3().copy(seat.facing).dot(towardRoad) < MINIMUM_FACING_COSINE)
    .map(() => `${built.id} bus stop@${JSON.stringify(stop.frame.centre)} bench faces away from the nearest lane`)
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))('bus stops in %s', (_, built) => {
  const stops = built.parts.solids.filter((solid) => solid.kind === 'busStop')

  test('open side faces the nearest lane', () => {
    expect(
      failureReport(
        'Bus stops facing away from the road',
        stops.flatMap((stop) => openSideFailure(built, stop)),
      ),
    ).toBe('')
  })

  test('bench faces the nearest lane', () => {
    expect(
      failureReport(
        'Bus stop benches facing away from the road',
        stops.flatMap((stop) => benchFailures(built, stop)),
      ),
    ).toBe('')
  })
})

describe('bus stops in the world', () => {
  test('the station has a bus stop to check', () => {
    const station = pocketsUnderTest().find((built) => built.id === 'station')
    if (!station) return
    expect(station.parts.solids.some((solid) => solid.kind === 'busStop')).toBe(true)
  })
})
