import { CatmullRomCurve3, Vector3 } from 'three'
import { SEA_RADIUS } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import { globeDirection, placementMapping, surfaceDistance, unitsInFrame, placementAxes } from './globe'
import { pocketEntrances, pockets, worldPaths, type PathWaypoint, type Pocket, type PocketId, type WorldPath } from './layout'

export interface PathRoute {
  halfWidth: number
  directions: Vector3[]
  boundsCentre: Vector3
  boundsCosine: number
}

const PATH_SPACING_UNITS = 0.9
const EDGE_INSET = 0.85
const STRAIGHT_EXIT_UNITS = 1.2
const BOUNDS_MARGIN_UNITS = 6

function edgePointTowards(pocket: Pocket, other: Pocket): UnitPoint {
  const [east, north] = unitsInFrame(placementAxes(pocket), globeDirection(other))
  const length = Math.hypot(east, north) || 1
  const distance = pocket.kit.flatRadius * EDGE_INSET
  return [(east / length) * distance, (north / length) * distance]
}

function entrancePoint(pocketId: PocketId, towards: PocketId) {
  const pinned = pocketEntrances[pocketId]?.[towards]
  if (pinned) return pinned
  return edgePointTowards(pockets[pocketId], pockets[towards])
}

function isJoin(waypoint: PathWaypoint): waypoint is { joinNearestPath: true } {
  return 'joinNearestPath' in waypoint
}

function nearestPathSample(routes: PathRoute[], from: Vector3) {
  const samples = routes.flatMap((route) => route.directions)
  return samples.reduce((nearest, sample) => (sample.dot(from) > nearest.dot(from) ? sample : nearest)).clone()
}

function waypointDirection(waypoint: Exclude<PathWaypoint, { joinNearestPath: true }>) {
  if (!('pocket' in waypoint)) return globeDirection(waypoint)
  const pocket: Pocket = pockets[waypoint.pocket]
  if ('point' in waypoint) return placementMapping(pocket).directionAt(waypoint.point)
  return placementMapping(pocket).directionAt(entrancePoint(waypoint.pocket, waypoint.entranceTowards))
}

function isEntrance(waypoint: PathWaypoint): waypoint is { pocket: PocketId; entranceTowards: PocketId } {
  return 'entranceTowards' in waypoint
}

function outsideEntrance(waypoint: { pocket: PocketId; entranceTowards: PocketId }) {
  const point = entrancePoint(waypoint.pocket, waypoint.entranceTowards)
  const distance = Math.hypot(point[0], point[1]) || 1
  const outward = (distance + STRAIGHT_EXIT_UNITS) / distance
  return placementMapping(pockets[waypoint.pocket]).directionAt([point[0] * outward, point[1] * outward])
}

function controlDirections(waypoints: PathWaypoint[], baseRoutes: PathRoute[]) {
  const directions: Vector3[] = []
  waypoints.forEach((waypoint, index) => {
    if (isJoin(waypoint)) return directions.push(nearestPathSample(baseRoutes, directions[directions.length - 1]))
    const isLast = index === waypoints.length - 1
    if (isEntrance(waypoint) && isLast) directions.push(outsideEntrance(waypoint))
    directions.push(waypointDirection(waypoint))
    if (isEntrance(waypoint) && index === 0) directions.push(outsideEntrance(waypoint))
  })
  return directions
}

function sampledDirections(waypoints: PathWaypoint[], baseRoutes: PathRoute[]) {
  const directions = controlDirections(waypoints, baseRoutes)
  const controls = directions.map((direction) => direction.multiplyScalar(SEA_RADIUS))
  const curve = new CatmullRomCurve3(controls, false, 'centripetal')
  const count = Math.max(2, Math.ceil(curve.getLength() / PATH_SPACING_UNITS) + 1)
  return curve.getSpacedPoints(count - 1).map((point) => point.normalize())
}

function routeBounds(directions: Vector3[]) {
  const centre = directions.reduce((total, direction) => total.add(direction), new Vector3()).normalize()
  const farthestAngle = Math.max(...directions.map((direction) => centre.angleTo(direction)))
  return { boundsCentre: centre, boundsCosine: Math.cos(Math.min(Math.PI, farthestAngle + BOUNDS_MARGIN_UNITS / SEA_RADIUS)) }
}

function routeOf(path: WorldPath, baseRoutes: PathRoute[]): PathRoute {
  const directions = sampledDirections(path.waypoints, baseRoutes)
  return { halfWidth: path.halfWidth, directions, ...routeBounds(directions) }
}

function joinsAnotherPath(path: WorldPath) {
  return path.waypoints.some(isJoin)
}

const baseRoutes = worldPaths.filter((path) => !joinsAnotherPath(path)).map((path) => routeOf(path, []))
const spurRoutes = worldPaths.filter(joinsAnotherPath).map((path) => routeOf(path, baseRoutes))

export const pathRoutes: PathRoute[] = [...baseRoutes, ...spurRoutes]

export function distanceOutsidePaths(direction: Vector3) {
  let nearest = Infinity
  for (const route of pathRoutes) {
    if (direction.dot(route.boundsCentre) < route.boundsCosine) continue
    for (const sample of route.directions) nearest = Math.min(nearest, surfaceDistance(direction, sample) - route.halfWidth)
  }
  return nearest
}
