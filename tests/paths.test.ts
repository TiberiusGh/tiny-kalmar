import { BufferGeometry, DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { describe, expect, test } from 'vitest'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import { globeDirection, surfaceDistance } from '../src/kalmar/world/globe'
import { pockets, worldPaths, type PathWaypoint, type Pocket, type PocketId } from '../src/kalmar/world/layout'
import { pathRoutes } from '../src/kalmar/world/pathRoutes'
import { pathGeometries } from '../src/kalmar/world/paths'
import { shoreAt } from '../src/kalmar/world/water'
import { failureReport, localPoint, testWorld } from './support/worldFixture'

const PROBE_HEIGHT = 2.5
const OBSTACLE_CLEARANCE = 0.2
const RIBBON_MINIMUM_LIFT = 0.01
const RIBBON_MAXIMUM_LIFT = 0.06
const FOREIGN_POCKET_INSET = 0.9
const LANE_SEARCH_HEIGHT = 0.3

function pocketIdsOf(waypoints: PathWaypoint[]) {
  return waypoints.flatMap((waypoint) => ('pocket' in waypoint ? [waypoint.pocket] : []))
}

function routeLabel(index: number) {
  const ids = pocketIdsOf(worldPaths[index].waypoints)
  return `path ${index} (${ids.join(' → ') || 'free'}${ids.length === 1 ? ' → nearest path' : ''})`
}

function nearestPocketDescription(direction: Vector3) {
  const entries = Object.entries<Pocket>(pockets).map(([id, pocket]) => ({ id, pocket, distance: surfaceDistance(direction, globeDirection(pocket)) }))
  const nearest = entries.reduce((best, entry) => (entry.distance < best.distance ? entry : best))
  return `${nearest.id} ${JSON.stringify(localPoint(nearest.pocket, direction))}`
}

function groundRadiusUnder(direction: Vector3) {
  const { groundCollider } = testWorld()
  const origin = direction.clone().multiplyScalar(LAND_TOP_RADIUS + PROBE_HEIGHT)
  const hit = groundCollider.raycastFirst(origin, direction.clone().negate(), PROBE_HEIGHT * 3)
  return hit ? hit.point.length() : null
}

function waterFailures(routeIndex: number) {
  return pathRoutes[routeIndex].directions
    .filter((direction) => shoreAt(direction)?.isWater)
    .map((direction) => `${routeLabel(routeIndex)} runs over water at ${nearestPocketDescription(direction)}`)
}

function foreignPocketFailures(routeIndex: number) {
  const ownPockets = new Set<string>(pocketIdsOf(worldPaths[routeIndex].waypoints))
  return pathRoutes[routeIndex].directions.flatMap((direction) => {
    const intruded = Object.entries<Pocket>(pockets).find(
      ([id, pocket]) => !ownPockets.has(id) && surfaceDistance(direction, globeDirection(pocket)) < pocket.kit.flatRadius * FOREIGN_POCKET_INSET,
    )
    return intruded ? [`${routeLabel(routeIndex)} cuts through pocket ${intruded[0]} at ${JSON.stringify(localPoint(intruded[1], direction))}`] : []
  })
}

function sidewaysProbes(directions: Vector3[], index: number, halfWidth: number) {
  const direction = directions[index]
  const next = directions[Math.min(directions.length - 1, index + 1)]
  const previous = directions[Math.max(0, index - 1)]
  const forward = next.clone().sub(previous)
  const side = new Vector3().crossVectors(direction, forward).normalize()
  return [-0.7, 0, 0.7].map((fraction) =>
    direction
      .clone()
      .addScaledVector(side, (fraction * halfWidth) / LAND_TOP_RADIUS)
      .normalize(),
  )
}

function obstacleFailures(routeIndex: number) {
  const { collider } = testWorld()
  const route = pathRoutes[routeIndex]
  return route.directions.flatMap((_, index) => {
    const blocked = sidewaysProbes(route.directions, index, route.halfWidth).find((probe) => {
      const ground = groundRadiusUnder(probe)
      if (ground === null) return false
      const origin = probe.clone().multiplyScalar(ground + PROBE_HEIGHT)
      const hit = collider.raycastFirst(origin, probe.clone().negate(), PROBE_HEIGHT * 2)
      return hit !== null && hit.point.length() - ground > OBSTACLE_CLEARANCE
    })
    return blocked ? [`${routeLabel(routeIndex)} blocked by a structure at ${nearestPocketDescription(blocked)}`] : []
  })
}

function ribbonHeightFailures() {
  const surfaces = pathGeometries().slice(pathRoutes.length)
  return surfaces.flatMap((surface, routeIndex) => {
    const positions = surface.getAttribute('position')
    const failures: string[] = []
    for (let vertex = 0; vertex < positions.count; vertex += 6) {
      const point = new Vector3().fromBufferAttribute(positions, vertex)
      const ground = groundRadiusUnder(point.clone().normalize())
      if (ground === null) continue
      const lift = point.length() - ground
      if (lift >= RIBBON_MINIMUM_LIFT && lift <= RIBBON_MAXIMUM_LIFT) continue
      failures.push(
        `${routeLabel(routeIndex)} ribbon ${lift < 0 ? 'under' : 'above'} the ground by ${Math.abs(lift).toFixed(2)} at ${nearestPocketDescription(point.clone().normalize())}`,
      )
    }
    return failures
  })
}

function laneUnder(pocketId: PocketId, direction: Vector3) {
  const built = testWorld().builtPockets.find((candidate) => candidate.id === pocketId)
  if (!built?.details) return false
  const bvh = new MeshBVH(new BufferGeometry().setAttribute('position', built.details.getAttribute('position')))
  const origin = direction.clone().multiplyScalar(LAND_TOP_RADIUS + LANE_SEARCH_HEIGHT)
  return bvh.raycastFirst(new Ray(origin, direction.clone().negate()), DoubleSide) !== null
}

function endpointFailures(routeIndex: number) {
  const route = pathRoutes[routeIndex]
  const waypoints = worldPaths[routeIndex].waypoints
  const ends = [
    { waypoint: waypoints[0], direction: route.directions[0] },
    { waypoint: waypoints[waypoints.length - 1], direction: route.directions[route.directions.length - 1] },
  ]
  return ends.flatMap(({ waypoint, direction }) => {
    if (!('pocket' in waypoint)) return []
    if (laneUnder(waypoint.pocket, direction)) return []
    return [
      `${routeLabel(routeIndex)} ends at ${waypoint.pocket} ${JSON.stringify(localPoint(pockets[waypoint.pocket], direction))} where the pocket has no lane`,
    ]
  })
}

describe('world paths', () => {
  const routeIndices = pathRoutes.map((_, index) => index)
  test('never run over water', () => {
    expect(failureReport('Paths over water', routeIndices.flatMap(waterFailures))).toBe('')
  })
  test('never cut through a pocket they do not connect', () => {
    expect(failureReport('Paths through foreign pockets', routeIndices.flatMap(foreignPocketFailures))).toBe('')
  })
  test('are not blocked by structures', () => {
    expect(failureReport('Blocked paths', routeIndices.flatMap(obstacleFailures))).toBe('')
  })
  test('lie on the ground, neither floating nor buried', () => {
    expect(failureReport('Path ribbon height', ribbonHeightFailures())).toBe('')
  })
  test('end on a lane inside the pocket', () => {
    expect(failureReport('Path ends without a lane', routeIndices.flatMap(endpointFailures))).toBe('')
  })
})
