import { describe, expect, test } from 'vitest'
import { habitats } from '../src/kalmar/world/creatures/habitats'
import { placementAxes, unitsInFrame } from '../src/kalmar/world/globe'
import { standUpSpot } from '../src/kalmar/world/standUpSpot'
import { failureReport, testWorld } from './support/worldFixture'

const ENCLOSURE_MARGIN = 0.25
const SEAT_HEIGHT_TOLERANCE = 0.04
const SEAT_PROBE_ABOVE = 0.6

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

  test('every bench seat is at sitting height so the seated pose rests on it', () => {
    const failures = seats.flatMap(({ seat, label }) => {
      const up = seat.position.clone().normalize()
      const hit = testWorld().collider.raycastFirst(seat.position.clone().addScaledVector(up, SEAT_PROBE_ABOVE), up.clone().negate(), SEAT_PROBE_ABOVE + 0.1)
      const seatHeight = hit ? hit.point.length() - seat.position.length() : 0
      return Math.abs(seatHeight - seat.seatHeight) > SEAT_HEIGHT_TOLERANCE
        ? [`${label} seat is ${seatHeight.toFixed(2)} high but sitting assumes ${seat.seatHeight}`]
        : []
    })
    expect(failures, failureReport('benches with a seat at the wrong height', failures)).toEqual([])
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
