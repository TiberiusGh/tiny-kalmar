import { describe, expect, test } from 'vitest'
import { surfacePoint } from '../src/kalmar/buildings/primitives'
import { withSurfaceMapping } from '../src/kalmar/surfaceMapping'
import { placementMapping } from '../src/kalmar/world/globe'
import { pockets } from '../src/kalmar/world/layout'
import { TRACK_LENGTH, trackPosesEvery } from '../src/kalmar/world/pockets/farjestaden/appelmaskenTrack'
import { DWELL_SECONDS, speedAtHeight } from '../src/kalmar/world/rides/coasterTrack'
import { createRides } from '../src/kalmar/world/rides/rides'

const TICK_SECONDS = 1 / 30
const SIMULATED_SECONDS = 180
const WHEEL_RADIUS = 1.4
const WHEEL_RADIUS_TOLERANCE = 0.15
const RADIUS_DRIFT_TOLERANCE = 1e-6
const RAIL_RIDE_TOLERANCE = 0.08
const MINIMUM_CROSSING_CLEARANCE = 0.9
const MINIMUM_LAPS = 3
const MINIMUM_WHEEL_TRAVEL = 2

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
  const trackPoints = withSurfaceMapping(placementMapping(pockets.farjestaden), () =>
    trackPosesEvery(0.04).map(({ pose }) => surfacePoint(pose.point, pose.height)),
  )
  let worstDistanceFromRails = 0
  let dwellTicks = 0

  for (let tick = 0; tick < SIMULATED_SECONDS / TICK_SECONDS; tick++) {
    rides.update({ elapsedSeconds: tick * TICK_SECONDS, deltaSeconds: TICK_SECONDS })
    if (rides.coaster.isDwelling()) dwellTicks += 1
    for (const car of rides.coaster.cars) {
      const nearest = Math.min(...trackPoints.map((point) => point.distanceTo(car.position)))
      worstDistanceFromRails = Math.max(worstDistanceFromRails, nearest)
    }
  }

  test('keeps every car on the rails', () => {
    expect(worstDistanceFromRails).toBeLessThan(RAIL_RIDE_TOLERANCE)
  })

  test('runs several laps and waits in the station between them', () => {
    expect(rides.coaster.lapsCompleted()).toBeGreaterThanOrEqual(MINIMUM_LAPS)
    expect(dwellTicks * TICK_SECONDS).toBeGreaterThan(MINIMUM_LAPS * (DWELL_SECONDS - 1))
    expect(speedAtHeight(0.4)).toBeGreaterThan(speedAtHeight(1.7))
  })

  test('leaves riders enough headroom where the track passes over itself', () => {
    const poses = trackPosesEvery(0.1)
    let tightest = Infinity
    for (const first of poses) {
      for (const second of poses) {
        const arcGap = Math.abs(first.distance - second.distance)
        if (Math.min(arcGap, TRACK_LENGTH - arcGap) < 2) continue
        const planGap = Math.hypot(first.pose.point[0] - second.pose.point[0], first.pose.point[1] - second.pose.point[1])
        if (planGap < 0.45) tightest = Math.min(tightest, Math.abs(first.pose.height - second.pose.height))
      }
    }
    expect(tightest).toBeGreaterThan(MINIMUM_CROSSING_CLEARANCE)
  })

  test('stays inside the park', () => {
    const farthest = Math.max(...trackPosesEvery(0.1).map(({ pose }) => Math.hypot(pose.point[0], pose.point[1])))
    expect(farthest).toBeLessThan(pockets.farjestaden.kit.flatRadius)
  })
})
