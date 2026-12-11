import { describe, expect, test } from 'vitest'
import { surfaceDistance } from '../src/kalmar/world/globe'
import { shoreAt } from '../src/kalmar/world/water'
import { dessiDirectionAt, dessiHeadingAt, dessiRouteLength } from '../src/gameplay/activities/dessi/dessiRoute'
import { placementMapping } from '../src/kalmar/world/globe'
import { pockets } from '../src/kalmar/world/layout'
import { BRIDGE_HALF_LENGTH } from '../src/kalmar/world/pockets/olandsBridge/profile'
import { badetJetty, ferryDirectionAt, ferryRouteLength, olandJetty } from '../src/gameplay/activities/ferryRoute'

const SAMPLE_SPACING_UNITS = 0.3
const JETTY_ZONE_UNITS = 1
const MAXIMUM_DISTANCE_TO_JETTY_END = 1.5
const MINIMUM_RIDE_UNITS = 8
const MINIMUM_DESSI_ROUTE_UNITS = 4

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

const DESSI_WATER_MARGIN_UNITS = 1
const MINIMUM_DISTANCE_TO_BRIDGE_UNITS = 1.5
const DECK_LINE_SAMPLE_COUNT = 80
const SHARPEST_DESSI_TURN_RADIANS_PER_UNIT = 1
const TURN_SAMPLE_COUNT = 200

function dessiSamples() {
  const count = Math.ceil(dessiRouteLength / SAMPLE_SPACING_UNITS)
  return Array.from({ length: count + 1 }, (_, index) => dessiDirectionAt(index / count))
}

function bridgeDeckLine() {
  const mapping = placementMapping(pockets.olandsbron)
  return Array.from({ length: DECK_LINE_SAMPLE_COUNT + 1 }, (_, index) =>
    mapping.directionAt([0, -BRIDGE_HALF_LENGTH + (index / DECK_LINE_SAMPLE_COUNT) * BRIDGE_HALF_LENGTH * 2]),
  )
}

describe('M/S Dessi route', () => {
  test('is long enough for a calm fourteen second crossing', () => {
    expect(dessiRouteLength).toBeGreaterThan(MINIMUM_DESSI_ROUTE_UNITS)
  })

  test('stays on water with at least one unit of margin', () => {
    const failures = dessiSamples()
      .map((direction, index) => ({ index, shore: shoreAt(direction) }))
      .filter(({ shore }) => !shore?.isWater || shore.shoreDistance < DESSI_WATER_MARGIN_UNITS)
      .map(({ index, shore }) => `sample ${index} water=${shore?.isWater} margin=${shore?.shoreDistance.toFixed(2)}`)
    expect(failures).toEqual([])
  })

  test('turns gently, with no kinks or S-bends tighter than a one unit radius', () => {
    const stepLength = dessiRouteLength / TURN_SAMPLE_COUNT
    const turns = Array.from(
      { length: TURN_SAMPLE_COUNT - 1 },
      (_, index) => dessiHeadingAt(index / TURN_SAMPLE_COUNT).angleTo(dessiHeadingAt((index + 1) / TURN_SAMPLE_COUNT)) / stepLength,
    )
    expect(Math.max(...turns)).toBeLessThanOrEqual(SHARPEST_DESSI_TURN_RADIANS_PER_UNIT)
  })

  test('keeps clear of the bridge deck line', () => {
    const deckLine = bridgeDeckLine()
    const closest = Math.min(...dessiSamples().flatMap((sample) => deckLine.map((deckPoint) => surfaceDistance(sample, deckPoint))))
    expect(closest).toBeGreaterThanOrEqual(MINIMUM_DISTANCE_TO_BRIDGE_UNITS)
  })
})
