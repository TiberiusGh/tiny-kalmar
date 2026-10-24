import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { SPAWN_SPREAD_UNITS, spawnDirectionAt } from '../src/character/spawn'
import { farjestadenLanding, mainlandLanding } from '../src/gameplay/activities/dessi/dessiRoute'
import { badetJetty, olandJetty } from '../src/gameplay/activities/ferryRoute'
import { SEA_RADIUS } from '../src/kalmar/projection'
import { habitats } from '../src/kalmar/world/creatures/habitats'
import { globeDirection, placementAxes, surfaceDistance, unitsInFrame } from '../src/kalmar/world/globe'
import { pockets } from '../src/kalmar/world/layout'
import { createRides } from '../src/kalmar/world/rides/rides'
import { standUpSpot } from '../src/kalmar/world/standUpSpot'
import { failureReport, testWorld } from './support/worldFixture'

interface ArrivalSpot {
  label: string
  position: Vector3
}

const PLAYER_RADIUS = 0.22
const BODY_PROBE_HEIGHTS = [0.25, 0.7]
const BODY_PROBE_DIRECTIONS = 8
const GROUND_PROBE_ABOVE = 0.6
const GROUND_PROBE_DEPTH = 1.5
const DECK_ABOVE_SEA = 0.05
const ENCLOSURE_MARGIN = 0.25
const ENCLOSURE_SEARCH_UNITS = 3
const WAY_OUT_DIRECTIONS = 16
const WAY_OUT_HEIGHT = 0.4
const WAY_OUT_UNITS = 2
const SPAWN_SAMPLE_BEARINGS = 8

function benchSpots(): ArrivalSpot[] {
  return testWorld().builtPockets.flatMap((built) =>
    built.parts.seats.flatMap((seat, index) => {
      const spot = standUpSpot(testWorld().collider, seat)
      return spot ? [{ label: `${built.id} bench ${index} stand-up`, position: spot }] : []
    }),
  )
}

function spawnSpots(): ArrivalSpot[] {
  const { planet } = testWorld()
  const edge = Array.from({ length: SPAWN_SAMPLE_BEARINGS }, (_, index) => {
    const direction = spawnDirectionAt(planet.spawnDirection, planet.radius, (index / SPAWN_SAMPLE_BEARINGS) * Math.PI * 2, SPAWN_SPREAD_UNITS)
    return { label: `spawn edge ${index}`, position: planet.surfacePosition(direction) }
  })
  return [{ label: 'spawn centre', position: planet.surfacePosition(planet.spawnDirection) }, ...edge]
}

function arrivalSpots(): ArrivalSpot[] {
  const { coaster } = createRides()
  return [
    ...benchSpots(),
    { label: 'Dessi landing on the mainland', position: mainlandLanding.position },
    { label: 'Dessi landing in Färjestaden', position: farjestadenLanding.position },
    { label: 'rowing boat landing at Badet', position: badetJetty.landingPosition },
    { label: 'rowing boat landing on Öland', position: olandJetty.landingPosition },
    { label: 'Äppelmasken exit', position: coaster.exitPosition },
    ...spawnSpots(),
  ]
}

function feetOf(spot: ArrivalSpot) {
  const up = spot.position.clone().normalize()
  const hit = testWorld().collider.raycastFirst(spot.position.clone().addScaledVector(up, GROUND_PROBE_ABOVE), up.clone().negate(), GROUND_PROBE_DEPTH)
  return hit?.point ?? null
}

function horizontalDirections(up: Vector3, count: number) {
  const helper = Math.abs(up.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
  const east = helper.cross(up).normalize()
  return Array.from({ length: count }, (_, index) => east.clone().applyAxisAngle(up, (index / count) * Math.PI * 2))
}

function isRayClear(origin: Vector3, direction: Vector3, length: number) {
  return testWorld().collider.raycastFirst(origin, direction, length) === null
}

function hasRoomForBody(feet: Vector3) {
  const up = feet.clone().normalize()
  return BODY_PROBE_HEIGHTS.every((height) => {
    const centre = feet.clone().addScaledVector(up, height)
    return horizontalDirections(up, BODY_PROBE_DIRECTIONS).every((direction) => isRayClear(centre, direction, PLAYER_RADIUS))
  })
}

function hasWayOut(feet: Vector3) {
  const up = feet.clone().normalize()
  const origin = feet.clone().addScaledVector(up, WAY_OUT_HEIGHT)
  return horizontalDirections(up, WAY_OUT_DIRECTIONS).some((direction) => isRayClear(origin, direction, WAY_OUT_UNITS))
}

function enclosureAt(feet: Vector3) {
  const direction = feet.clone().normalize()
  return habitats.find((habitat) => {
    const pocket = pockets[habitat.pocketId]
    if (surfaceDistance(direction, globeDirection(pocket)) > pocket.kit.flatRadius + ENCLOSURE_SEARCH_UNITS) return false
    return habitat.pasture.depthInside(unitsInFrame(placementAxes(pocket), feet)) > -ENCLOSURE_MARGIN
  })
}

function problemsAt(spot: ArrivalSpot) {
  const feet = feetOf(spot)
  if (!feet) return [`${spot.label} has no ground or deck underneath`]
  const problems: string[] = []
  if (feet.length() < SEA_RADIUS + DECK_ABOVE_SEA) problems.push(`${spot.label} lands in the water`)
  if (!hasRoomForBody(feet)) problems.push(`${spot.label} has no room for the body`)
  if (!hasWayOut(feet)) problems.push(`${spot.label} is boxed in`)
  const enclosure = enclosureAt(feet)
  if (enclosure) problems.push(`${spot.label} is inside the ${enclosure.species} enclosure`)
  return problems
}

describe('every place the game moves the player to', () => {
  const spots = arrivalSpots()

  test('covers benches, ferries, the coaster and the spawn', () => {
    expect(spots.length).toBeGreaterThan(20)
  })

  test('has ground, room for the body, a way out and is outside every enclosure', () => {
    const failures = spots.flatMap(problemsAt)
    expect(failures, failureReport('arrival spots with problems', failures)).toEqual([])
  })
})
