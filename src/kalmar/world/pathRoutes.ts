import { CatmullRomCurve3, Vector3 } from 'three'
import { SEA_RADIUS } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import { globeDirection, placementMapping, surfaceDistance, unitsInFrame, placementAxes } from './globe'
import { pockets, worldPaths, type PathWaypoint, type Pocket } from './layout'

export interface PathRoute {
  halfWidth: number
  directions: Vector3[]
  boundsCentre: Vector3
  boundsCosine: number
}

const PATH_SPACING_UNITS = 0.9
const EDGE_INSET = 0.85
const BOUNDS_MARGIN_UNITS = 6

function edgePointTowards(pocket: Pocket, other: Pocket): UnitPoint {
  const [east, north] = unitsInFrame(placementAxes(pocket), globeDirection(other))
  const length = Math.hypot(east, north) || 1
  const distance = pocket.kit.flatRadius * EDGE_INSET
  return [(east / length) * distance, (north / length) * distance]
}

function waypointDirection(waypoint: PathWaypoint) {
  if (!('pocket' in waypoint)) return globeDirection(waypoint)
  const pocket: Pocket = pockets[waypoint.pocket]
  if ('point' in waypoint) return placementMapping(pocket).directionAt(waypoint.point)
  return placementMapping(pocket).directionAt(edgePointTowards(pocket, pockets[waypoint.edgeTowards]))
}

function sampledDirections(waypoints: PathWaypoint[]) {
  const controls = waypoints.map((waypoint) => waypointDirection(waypoint).multiplyScalar(SEA_RADIUS))
  const curve = new CatmullRomCurve3(controls, false, 'centripetal')
  const count = Math.max(2, Math.ceil(curve.getLength() / PATH_SPACING_UNITS) + 1)
  return curve.getSpacedPoints(count - 1).map((point) => point.normalize())
}

function routeBounds(directions: Vector3[]) {
  const centre = directions.reduce((total, direction) => total.add(direction), new Vector3()).normalize()
  const farthestAngle = Math.max(...directions.map((direction) => centre.angleTo(direction)))
  return { boundsCentre: centre, boundsCosine: Math.cos(Math.min(Math.PI, farthestAngle + BOUNDS_MARGIN_UNITS / SEA_RADIUS)) }
}

export const pathRoutes: PathRoute[] = worldPaths.map((path) => {
  const directions = sampledDirections(path.waypoints)
  return { halfWidth: path.halfWidth, directions, ...routeBounds(directions) }
})

export function distanceOutsidePaths(direction: Vector3) {
  let nearest = Infinity
  for (const route of pathRoutes) {
    if (direction.dot(route.boundsCentre) < route.boundsCosine) continue
    for (const sample of route.directions) nearest = Math.min(nearest, surfaceDistance(direction, sample) - route.halfWidth)
  }
  return nearest
}
