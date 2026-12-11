import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import { isOnLaneOf, isPaved, nearbyGrounds } from '../src/kalmar/world/groundCover'
import { distanceOutsidePaths } from '../src/kalmar/world/pathRoutes'
import { failureReport, localPoint, pocketsUnderTest, testWorld, type BuiltPocket } from './support/worldFixture'

const BARRIER_KINDS = ['fence', 'hedge', 'wall']
const KINDS_ALLOWED_ON_PLAZAS = ['wall']
const BARRIER_BASE_HEIGHT = 0.15
const PATH_EDGE_MARGIN = 0.1

function blockedWalkways(built: BuiltPocket) {
  const grounds = testWorld().builtPockets
  return built.parts.entities
    .filter((entity) => BARRIER_KINDS.includes(entity.kind))
    .flatMap((barrier) => {
      for (let index = 0; index < barrier.positions.length; index += 3) {
        const vertex = new Vector3(barrier.positions[index], barrier.positions[index + 1], barrier.positions[index + 2])
        if (vertex.length() - LAND_TOP_RADIUS > BARRIER_BASE_HEIGHT) continue
        const direction = vertex.clone().normalize()
        const isOnPath = distanceOutsidePaths(direction) < -PATH_EDGE_MARGIN
        const blocksWalkway = KINDS_ALLOWED_ON_PLAZAS.includes(barrier.kind) ? isOnLaneOf : isPaved
        const isOnLane = nearbyGrounds(direction, grounds).some((ground) => blocksWalkway(ground, direction))
        if (isOnPath || isOnLane)
          return [
            `${built.id} ${barrier.kind} at ${JSON.stringify(localPoint(built.pocket, direction))} stands on a ${isOnPath ? 'world path' : 'lane or pavement'}`,
          ]
      }
      return []
    })
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))('barriers in %s', (_, built) => {
  test('fences, hedges and walls do not block lanes or paths', () => {
    expect(failureReport('Blocked walkways', blockedWalkways(built))).toBe('')
  })
})
