import { describe, expect, test } from 'vitest'
import { surfaceDistance } from '../src/kalmar/world/globe'
import { shoreAt } from '../src/kalmar/world/water'
import { badetJetty, ferryDirectionAt, ferryRouteLength, olandJetty } from '../src/gameplay/activities/ferryRoute'

const SAMPLE_SPACING_UNITS = 0.3
const JETTY_ZONE_UNITS = 1
const MAXIMUM_DISTANCE_TO_JETTY_END = 1.5
const MINIMUM_RIDE_UNITS = 8

function routeSamples() {
  const count = Math.ceil(ferryRouteLength / SAMPLE_SPACING_UNITS)
  return Array.from({ length: count + 1 }, (_, index) => {
    const fraction = index / count
    return { distanceAlongRoute: fraction * ferryRouteLength, direction: ferryDirectionAt(fraction) }
  })
}

describe('rowing route across Kalmarsund', () => {
  test('is long enough to row for about ten seconds', () => {
    expect(ferryRouteLength).toBeGreaterThan(MINIMUM_RIDE_UNITS)
  })

  test('stays on water except right at the jetties', () => {
    const failures = routeSamples()
      .filter(({ distanceAlongRoute }) => distanceAlongRoute > JETTY_ZONE_UNITS && distanceAlongRoute < ferryRouteLength - JETTY_ZONE_UNITS)
      .filter(({ direction }) => !shoreAt(direction)?.isWater)
      .map(({ distanceAlongRoute }) => distanceAlongRoute.toFixed(1))
    expect(failures).toEqual([])
  })

  test('starts and ends next to the jetty ends', () => {
    expect(surfaceDistance(ferryDirectionAt(0), badetJetty.endDirection)).toBeLessThan(MAXIMUM_DISTANCE_TO_JETTY_END)
    expect(surfaceDistance(ferryDirectionAt(1), olandJetty.endDirection)).toBeLessThan(MAXIMUM_DISTANCE_TO_JETTY_END)
  })
})
