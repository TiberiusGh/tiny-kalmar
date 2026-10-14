import type { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import type { UnitPoint } from '../src/kalmar/sphericalGeometry'
import { placementAxes, unitsInFrame } from '../src/kalmar/world/globe'
import { pockets } from '../src/kalmar/world/layout'
import { TRACK_NODES, TRACK_HALF_THICKNESS } from '../src/kalmar/world/pockets/farjestaden/rollerCoaster'
import { speedAtHeight, TRACK_LENGTH } from '../src/kalmar/world/rides/coasterTrack'
import { createRides } from '../src/kalmar/world/rides/rides'

const TICK_SECONDS = 1 / 30
const SIMULATED_SECONDS = 180
const WHEEL_RADIUS = 1.4
const WHEEL_RADIUS_TOLERANCE = 0.15
const RADIUS_DRIFT_TOLERANCE = 1e-6
const TRACK_POSITION_TOLERANCE = 0.01
const TRACK_HEIGHT_TOLERANCE = 0.03
const MINIMUM_LAPS = 3
const MINIMUM_WHEEL_TRAVEL = 2

const axes = placementAxes(pockets.farjestaden)

function distanceToSegment(point: UnitPoint, from: UnitPoint, to: UnitPoint) {
  const [alongEast, alongNorth] = [to[0] - from[0], to[1] - from[1]]
  const fraction = Math.max(0, Math.min(1, ((point[0] - from[0]) * alongEast + (point[1] - from[1]) * alongNorth) / (alongEast ** 2 + alongNorth ** 2)))
  return { distance: Math.hypot(point[0] - (from[0] + alongEast * fraction), point[1] - (from[1] + alongNorth * fraction)), fraction }
}

function nearestTrackPoint(point: UnitPoint) {
  const candidates = TRACK_NODES.map((node, index) => {
    const next = TRACK_NODES[(index + 1) % TRACK_NODES.length]
    const { distance, fraction } = distanceToSegment(point, node.point, next.point)
    return { distance, height: node.height + (next.height - node.height) * fraction }
  })
  return candidates.reduce((best, candidate) => (candidate.distance < best.distance ? candidate : best))
}

function localPose(position: Vector3) {
  return { point: unitsInFrame(axes, position), height: position.length() - LAND_TOP_RADIUS }
}

describe('ferris wheel', () => {
  const rides = createRides()
  const { hubPosition, gondolas } = rides.ferrisWheel
  const startRadii = gondolas.map((gondola) => gondola.offsetFromHub.length())
  const wheelAxis = gondolas[0].offsetFromHub.clone().cross(gondolas[1].offsetFromHub).normalize()
  const firstPosition = gondolas[0].mesh.position.clone()
  const worst = { radiusDrift: 0, planeDrift: 0, travel: 0 }

  for (let tick = 0; tick < SIMULATED_SECONDS / TICK_SECONDS; tick++) {
    rides.update({ elapsedSeconds: tick * TICK_SECONDS, deltaSeconds: TICK_SECONDS })
    gondolas.forEach((gondola, index) => {
      const offset = gondola.mesh.position.clone().sub(hubPosition)
      worst.radiusDrift = Math.max(worst.radiusDrift, Math.abs(offset.length() - startRadii[index]))
      worst.planeDrift = Math.max(worst.planeDrift, Math.abs(offset.dot(wheelAxis)))
    })
    worst.travel = Math.max(worst.travel, gondolas[0].mesh.position.distanceTo(firstPosition))
  }

  test('keeps every gondola on the rim circle in the wheel plane', () => {
    expect(worst.radiusDrift).toBeLessThan(RADIUS_DRIFT_TOLERANCE)
    expect(worst.planeDrift).toBeLessThan(WHEEL_RADIUS_TOLERANCE)
    for (const radius of startRadii) expect(Math.abs(radius - WHEEL_RADIUS)).toBeLessThan(WHEEL_RADIUS_TOLERANCE)
  })

  test('actually turns', () => {
    expect(worst.travel).toBeGreaterThan(MINIMUM_WHEEL_TRAVEL)
  })
})

describe('roller coaster', () => {
  const rides = createRides()
  const worst = { position: 0, height: 0 }
  let leadDistanceTravelled = 0
  let previousLeadPosition = rides.coaster.cars[0].position.clone()

  for (let tick = 0; tick < SIMULATED_SECONDS / TICK_SECONDS; tick++) {
    rides.update({ elapsedSeconds: tick * TICK_SECONDS, deltaSeconds: TICK_SECONDS })
    for (const car of rides.coaster.cars) {
      const pose = localPose(car.position)
      const nearest = nearestTrackPoint(pose.point)
      worst.position = Math.max(worst.position, nearest.distance)
      worst.height = Math.max(worst.height, Math.abs(pose.height - TRACK_HALF_THICKNESS - nearest.height))
    }
    leadDistanceTravelled += rides.coaster.cars[0].position.distanceTo(previousLeadPosition)
    previousLeadPosition = rides.coaster.cars[0].position.clone()
  }

  test('keeps every car on the track', () => {
    expect(worst.position).toBeLessThan(TRACK_POSITION_TOLERANCE)
    expect(worst.height).toBeLessThan(TRACK_HEIGHT_TOLERANCE)
  })

  test('runs several laps, slowest at the top', () => {
    expect(leadDistanceTravelled).toBeGreaterThan(MINIMUM_LAPS * TRACK_LENGTH)
    expect(speedAtHeight(0.4)).toBeGreaterThan(speedAtHeight(2.5))
  })
})
