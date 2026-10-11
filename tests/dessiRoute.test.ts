import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { DESSI_HULL_BOX } from '../src/gameplay/activities/dessi/dessiModel'
import { dessiDirectionAt, dessiHeadingAt } from '../src/gameplay/activities/dessi/dessiRoute'
import { SEA_RADIUS } from '../src/kalmar/projection'
import { failureReport, testWorld } from './support/worldFixture'

const ROUTE_SAMPLES = 240
const HULL_INSET = 0.9
const SHORE_GRAZE_TOLERANCE = 0.08
const ALONG_STEPS = [-1, -0.5, 0, 0.5, 1]
const ACROSS_STEPS = [-1, 0, 1]

function hullSampleDirections(fraction: number) {
  const up = dessiDirectionAt(fraction)
  const ahead = dessiHeadingAt(fraction)
  const side = new Vector3().crossVectors(up, ahead)
  const centre = up.clone().multiplyScalar(SEA_RADIUS)
  return ALONG_STEPS.flatMap((along) =>
    ACROSS_STEPS.map((across) =>
      centre
        .clone()
        .addScaledVector(ahead, along * DESSI_HULL_BOX.halfAlong * HULL_INSET)
        .addScaledVector(side, across * DESSI_HULL_BOX.halfAcross * HULL_INSET)
        .normalize(),
    ),
  )
}

function blockedHeight(direction: Vector3) {
  const top = SEA_RADIUS + DESSI_HULL_BOX.top
  const depth = DESSI_HULL_BOX.top - SHORE_GRAZE_TOLERANCE
  const hit = testWorld().collider.raycastFirst(direction.clone().multiplyScalar(top), direction.clone().negate(), depth)
  return hit ? DESSI_HULL_BOX.top - hit.distance : null
}

function routeCollisions() {
  return Array.from({ length: ROUTE_SAMPLES + 1 }, (_, index) => index / ROUTE_SAMPLES).flatMap((fraction) => {
    const heights = hullSampleDirections(fraction).flatMap((direction) => blockedHeight(direction) ?? [])
    if (heights.length === 0) return []
    return [`at ${(fraction * 100).toFixed(1)}% of the route the hull meets scenery ${Math.max(...heights).toFixed(2)} above the water`]
  })
}

describe('the Dessi route', () => {
  test('never sails through bridges, quays or other scenery', () => {
    expect(failureReport('Dessi collisions', routeCollisions(), 500)).toBe('')
  })
})
