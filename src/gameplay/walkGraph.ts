import { Vector3 } from 'three'
import { SEA_RADIUS } from '../kalmar/projection'
import { placementMapping } from '../kalmar/world/globe'
import type { Pocket } from '../kalmar/world/layout'
import type { PathRoute } from '../kalmar/world/pathRoutes'
import { clearedRouteInSteps, isStraightWalkClear, type RouteClearance, type RouteEnd } from './routeClearance'

export interface WalkRoute {
  directions: Vector3[]
  distances: number[]
  totalDistance: number
  lateralLimit: number
  feetRadii: number[]
  stopDistances: number[]
  startNode: number
  endNode: number
}

export interface NodeDeparture {
  routeIndex: number
  fromStart: boolean
}

export interface WalkGraph {
  routes: WalkRoute[]
  nodeDepartures: NodeDeparture[][]
}

interface RouteGeometry {
  directions: Vector3[]
  lateralLimit: number
}

const JOIN_DISTANCE = 3
const SAMPLE_SPACING = 0.9
const WORLD_LATERAL_FRACTION = 0.45
const POCKET_LATERAL_LIMIT = 0.35
const STOP_DISTANCE = 2
const MINIMUM_ROUTE_DIRECTIONS = 2
const SLICE_MILLISECONDS = 8

function arcDistance(from: Vector3, to: Vector3) {
  return from.angleTo(to) * SEA_RADIUS
}

function cumulativeDistances(directions: Vector3[]) {
  const distances = [0]
  for (let index = 1; index < directions.length; index++) {
    distances.push(distances[index - 1] + arcDistance(directions[index - 1], directions[index]))
  }
  return distances
}

function densifiedSegment(from: Vector3, to: Vector3) {
  const steps = Math.max(1, Math.ceil(arcDistance(from, to) / SAMPLE_SPACING))
  return Array.from({ length: steps }, (_, step) =>
    from
      .clone()
      .lerp(to, step / steps)
      .normalize(),
  )
}

function densified(directions: Vector3[]) {
  const dense = directions.slice(0, -1).flatMap((direction, index) => densifiedSegment(direction, directions[index + 1]))
  return [...dense, directions[directions.length - 1].clone()]
}

function worldGeometry(route: PathRoute): RouteGeometry {
  return { directions: route.directions, lateralLimit: route.halfWidth * WORLD_LATERAL_FRACTION }
}

function pocketGeometries(pocket: Pocket): RouteGeometry[] {
  const mapping = placementMapping(pocket)
  return (pocket.kit.walkRoutes ?? [])
    .filter((points) => points.length >= MINIMUM_ROUTE_DIRECTIONS)
    .map((points) => ({ directions: densified(points.map((point) => mapping.directionAt(point))), lateralLimit: POCKET_LATERAL_LIMIT }))
}

function placeDirections(pockets: Pocket[]) {
  return pockets.flatMap((pocket) => {
    const mapping = placementMapping(pocket)
    return Object.values(pocket.kit.places).map((point) => mapping.directionAt(point))
  })
}

function stopDistancesNear(directions: Vector3[], distances: number[], places: Vector3[]) {
  const stops: number[] = []
  for (const place of places) {
    let nearestIndex = 0
    let nearestDistance = Infinity
    directions.forEach((direction, index) => {
      const distance = arcDistance(direction, place)
      if (distance < nearestDistance) [nearestIndex, nearestDistance] = [index, distance]
    })
    if (nearestDistance < STOP_DISTANCE) stops.push(distances[nearestIndex])
  }
  return stops.sort((first, second) => first - second)
}

function canJoin(junction: RouteEnd[], end: RouteEnd, clearance: RouteClearance) {
  return junction.every((member) => arcDistance(member.direction, end.direction) < JOIN_DISTANCE && isStraightWalkClear(clearance, member, end))
}

function junctionIndexFor(junctions: RouteEnd[][], end: RouteEnd, clearance: RouteClearance) {
  const existing = junctions.findIndex((junction) => canJoin(junction, end, clearance))
  if (existing >= 0) {
    junctions[existing].push(end)
    return existing
  }
  junctions.push([end])
  return junctions.length - 1
}

function* walkRouteInSteps(
  { directions: authored, lateralLimit }: RouteGeometry,
  places: Vector3[],
  junctions: RouteEnd[][],
  clearance: RouteClearance,
): Generator<void, WalkRoute> {
  const { directions, feetRadii, leftRoom, rightRoom } = yield* clearedRouteInSteps(authored, lateralLimit, clearance)
  const roomEverywhere = Math.min(lateralLimit, ...leftRoom, ...rightRoom)
  const distances = cumulativeDistances(directions)
  return {
    directions,
    distances,
    totalDistance: distances[distances.length - 1],
    lateralLimit: roomEverywhere,
    feetRadii,
    stopDistances: stopDistancesNear(directions, distances, places),
    startNode: junctionIndexFor(junctions, { direction: directions[0], feetRadius: feetRadii[0] }, clearance),
    endNode: junctionIndexFor(junctions, { direction: directions[directions.length - 1], feetRadius: feetRadii[feetRadii.length - 1] }, clearance),
  }
}

function departuresFrom(routes: WalkRoute[], junctionCount: number) {
  const nodeDepartures: NodeDeparture[][] = Array.from({ length: junctionCount }, () => [])
  routes.forEach((route, routeIndex) => {
    nodeDepartures[route.startNode].push({ routeIndex, fromStart: true })
    nodeDepartures[route.endNode].push({ routeIndex, fromStart: false })
  })
  return nodeDepartures
}

function* walkGraphInSteps(worldRoutes: PathRoute[], pockets: Pocket[], clearance: RouteClearance): Generator<void, WalkGraph> {
  const geometries = [...worldRoutes.map(worldGeometry), ...pockets.flatMap(pocketGeometries)]
  const places = placeDirections(pockets)
  const junctions: RouteEnd[][] = []
  const routes: WalkRoute[] = []
  for (const geometry of geometries) routes.push(yield* walkRouteInSteps(geometry, places, junctions, clearance))
  return { routes, nodeDepartures: departuresFrom(routes, junctions.length) }
}

export function buildWalkGraph(worldRoutes: PathRoute[], pockets: Pocket[], clearance: RouteClearance): WalkGraph {
  const building = walkGraphInSteps(worldRoutes, pockets, clearance)
  let step = building.next()
  while (!step.done) step = building.next()
  return step.value
}

function waitForNextTask() {
  return new Promise<void>((resolve) => setTimeout(resolve, 0))
}

export async function buildWalkGraphBetweenFrames(worldRoutes: PathRoute[], pockets: Pocket[], clearance: RouteClearance): Promise<WalkGraph> {
  const building = walkGraphInSteps(worldRoutes, pockets, clearance)
  let step = building.next()
  while (!step.done) {
    const sliceEnd = performance.now() + SLICE_MILLISECONDS
    while (!step.done && performance.now() < sliceEnd) step = building.next()
    if (!step.done) await waitForNextTask()
  }
  return step.value
}
