import { describe, expect, test } from 'vitest'
import { habitats } from '../src/kalmar/world/creatures/habitats'
import { placementAxes, unitsInFrame } from '../src/kalmar/world/globe'
import { standUpSpot } from '../src/kalmar/world/standUpSpot'
import { failureReport, testWorld } from './support/worldFixture'

const ENCLOSURE_MARGIN = 0.25

function seatsWithPockets() {
  return testWorld().builtPockets.flatMap((built) => built.parts.seats.map((seat, index) => ({ built, seat, label: `${built.id} bench ${index}` })))
}

function enclosureContaining(built: ReturnType<typeof seatsWithPockets>[number]['built'], spot: Parameters<typeof unitsInFrame>[1]) {
  const point = unitsInFrame(placementAxes(built.pocket), spot)
  return habitats.find((habitat) => habitat.pocketId === built.id && habitat.pasture.depthInside(point) > -ENCLOSURE_MARGIN)
}

describe('standing up from a bench', () => {
  const seats = seatsWithPockets()

  test('the world has benches to sit on', () => {
    expect(seats.length).toBeGreaterThan(10)
  })

  test('every bench has a clear spot to stand up on', () => {
    const failures = seats.flatMap(({ seat, label }) => (standUpSpot(testWorld().collider, seat) ? [] : [label]))
    expect(failures, failureReport('benches without a clear stand-up spot', failures)).toEqual([])
  })

  test('standing up never puts you inside an animal enclosure', () => {
    const failures = seats.flatMap(({ built, seat, label }) => {
      const spot = standUpSpot(testWorld().collider, seat)
      const enclosure = spot ? enclosureContaining(built, spot) : undefined
      return enclosure ? [`${label} stands up in the ${enclosure.species} enclosure`] : []
    })
    expect(failures, failureReport('benches that stand you up inside an enclosure', failures)).toEqual([])
  })
})
