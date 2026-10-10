import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { createCharacterController } from '../src/character/controller'
import { globeDirection, placementMapping, surfaceDistance } from '../src/kalmar/world/globe'
import { pockets, worldPaths, type Pocket } from '../src/kalmar/world/layout'
import { pathRoutes } from '../src/kalmar/world/pathRoutes'
import { failureReport, localPoint, pocketsUnderTest, testWorld } from './support/worldFixture'

const TICK_SECONDS = 1 / 60
const ARRIVAL_DISTANCE = 0.7
const WALK_SPEED_ESTIMATE = 2.5
const PATIENCE_FACTOR = 2.5
const MINIMUM_LEG_SECONDS = 1.5
const TARGET_STRIDE = 3
const SPAWN_LIFT = 0.3

function createWalker(start: Vector3) {
  const { collider, planet } = testWorld()
  const controller = createCharacterController({
    collider,
    spawnPosition: planet.surfacePosition(start).addScaledVector(start, SPAWN_LIFT),
    capsuleRadius: 0.22,
    capsuleHeight: 1.1,
    waterSurfaceRadius: planet.waterRadius,
  })
  let position = planet.surfacePosition(start).addScaledVector(start, SPAWN_LIFT)

  function walkTo(target: Vector3) {
    const legSeconds = Math.max(MINIMUM_LEG_SECONDS, (surfaceDistance(position.clone().normalize(), target) / WALK_SPEED_ESTIMATE) * PATIENCE_FACTOR)
    for (let tick = 0; tick < legSeconds / TICK_SECONDS; tick++) {
      if (surfaceDistance(position.clone().normalize(), target) < ARRIVAL_DISTANCE) return true
      const towardTarget = target.clone().multiplyScalar(position.length()).sub(position)
      const state = controller.update(TICK_SECONDS, { right: 0, forward: 1, sprint: false, jumpRequested: false }, towardTarget)
      position = state.position.clone()
    }
    return surfaceDistance(position.clone().normalize(), target) < ARRIVAL_DISTANCE
  }

  return { walkTo, position: () => position.clone().normalize() }
}

function nearestPocketDescription(direction: Vector3) {
  const entries = Object.entries<Pocket>(pockets).map(([id, pocket]) => ({ id, pocket, distance: surfaceDistance(direction, globeDirection(pocket)) }))
  const nearest = entries.reduce((best, entry) => (entry.distance < best.distance ? entry : best))
  return `${nearest.id} ${JSON.stringify(localPoint(nearest.pocket, direction))}`
}

function strideTargets(directions: Vector3[]) {
  const targets = directions.filter((_, index) => index % TARGET_STRIDE === 0)
  return [...targets.slice(1), directions[directions.length - 1]]
}

function walkFailure(label: string, directions: Vector3[]) {
  const walker = createWalker(directions[0])
  for (const target of strideTargets(directions)) {
    if (walker.walkTo(target)) continue
    return `${label} stuck at ${nearestPocketDescription(walker.position())} trying to reach ${nearestPocketDescription(target)}`
  }
  return null
}

function routeFailures(reverse: boolean) {
  return pathRoutes.flatMap((route, index) => {
    const pocketNames = worldPaths[index].waypoints.flatMap((waypoint) => ('pocket' in waypoint ? [waypoint.pocket] : []))
    const directions = reverse ? [...route.directions].reverse() : route.directions
    const failure = walkFailure(`path ${index} (${pocketNames.join(' → ')})${reverse ? ' reversed' : ''}`, directions)
    return failure ? [failure] : []
  })
}

function densifiedRoute(pocket: Pocket, points: [number, number][]) {
  const mapping = placementMapping(pocket)
  const directions: Vector3[] = []
  for (let index = 0; index < points.length - 1; index++) {
    const [start, end] = [points[index], points[index + 1]]
    const steps = Math.max(1, Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) / 0.8))
    for (let step = 0; step < steps; step++) {
      const fraction = step / steps
      directions.push(mapping.directionAt([start[0] + (end[0] - start[0]) * fraction, start[1] + (end[1] - start[1]) * fraction]))
    }
  }
  directions.push(mapping.directionAt(points[points.length - 1]))
  return directions
}

describe('a walking player', () => {
  test('can walk every world path end to end', () => {
    expect(failureReport('Unwalkable paths', routeFailures(false))).toBe('')
  })
  test('can walk every world path backwards', () => {
    expect(failureReport('Unwalkable paths', routeFailures(true))).toBe('')
  })
  test.each(pocketsUnderTest().map((built) => [built.id, built] as const))('can walk the walk routes of %s', (_, built) => {
    const routes = built.pocket.kit.walkRoutes ?? []
    const failures = routes.flatMap((route, index) => {
      const failure = walkFailure(`${built.id} walk route ${index}`, densifiedRoute(built.pocket, route))
      return failure ? [failure] : []
    })
    expect(failureReport('Unwalkable pocket routes', failures)).toBe('')
  })
})
