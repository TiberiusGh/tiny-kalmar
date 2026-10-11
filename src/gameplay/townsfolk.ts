import { SEA_RADIUS } from '../kalmar/projection'
import { Matrix4, Quaternion, Vector3, type Scene } from 'three'
import type { Avatar } from '../character/avatar'
import { seededOutfit, type Outfit } from '../character/outfit'
import type { Planet } from '../planet/planet'
import type { PathRoute } from '../kalmar/world/pathRoutes'

const WALKER_COUNT = 10
const MINIMUM_ROUTE_DIRECTIONS = 12
const START_FRACTION_STEP = 0.37
const WALK_SPEED = 1.05
const PAUSE_SECONDS = 2.5
const VISIBLE_DISTANCE = 18
const PLANET_RADIUS = SEA_RADIUS
const SIDEWAYS_FRACTION = 0.45

interface RouteTravel {
  route: PathRoute
  distances: number[]
  totalDistance: number
}

interface WalkerPose {
  direction: Vector3
  forward: Vector3
}

interface PlacedWalker {
  position: Vector3
  quaternion: Quaternion
}

interface Walker {
  travel: RouteTravel
  avatar: Avatar
  distanceAlong: number
  headingSign: number
  pauseRemaining: number
}

interface Frame {
  deltaSeconds: number
  playerPosition: Vector3
}

function cumulativeDistances(directions: Vector3[]) {
  const distances = [0]
  for (let index = 1; index < directions.length; index++) {
    distances.push(distances[index - 1] + directions[index - 1].angleTo(directions[index]) * PLANET_RADIUS)
  }
  return distances
}

function buildTravel(route: PathRoute): RouteTravel {
  const distances = cumulativeDistances(route.directions)
  return { route, distances, totalDistance: distances[distances.length - 1] }
}

function clampDistance(distanceAlong: number, totalDistance: number) {
  return Math.min(Math.max(distanceAlong, 0), totalDistance)
}

function segmentIndexAt(travel: RouteTravel, distanceAlong: number) {
  const lastIndex = travel.distances.length - 1
  for (let index = 0; index < lastIndex; index++) {
    if (distanceAlong <= travel.distances[index + 1]) return index
  }
  return lastIndex - 1
}

function directionAlong(travel: RouteTravel, distanceAlong: number) {
  const index = segmentIndexAt(travel, distanceAlong)
  const start = travel.distances[index]
  const span = travel.distances[index + 1] - start
  const fraction = span < 1e-6 ? 0 : (distanceAlong - start) / span
  return travel.route.directions[index].clone().lerp(travel.route.directions[index + 1], fraction).normalize()
}

function tangentComponent(vector: Vector3, up: Vector3) {
  return vector.clone().addScaledVector(up, -vector.dot(up))
}

function tangentAlong(travel: RouteTravel, distanceAlong: number, headingSign: number, direction: Vector3) {
  const index = segmentIndexAt(travel, distanceAlong)
  const step = travel.route.directions[index + 1].clone().sub(travel.route.directions[index])
  return tangentComponent(step.multiplyScalar(headingSign), direction).normalize()
}

function poseAlong(travel: RouteTravel, distanceAlong: number, headingSign: number): WalkerPose {
  const direction = directionAlong(travel, distanceAlong)
  const forward = tangentAlong(travel, distanceAlong, headingSign, direction)
  const side = new Vector3().crossVectors(forward, direction).normalize()
  const sideways = (travel.route.halfWidth * SIDEWAYS_FRACTION) / PLANET_RADIUS
  direction.addScaledVector(side, sideways).normalize()
  return { direction, forward }
}

function orientationFrom(forward: Vector3, up: Vector3) {
  const right = new Vector3().crossVectors(forward, up).normalize()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, up, forward.clone().negate()))
}

function placeAlong(pose: WalkerPose, planet: Planet): PlacedWalker {
  const up = pose.direction.clone()
  const forward = tangentComponent(pose.forward, up).normalize()
  return { position: planet.surfacePosition(up), quaternion: orientationFrom(forward, up) }
}

function resumeFromPause(walker: Walker, deltaSeconds: number) {
  walker.pauseRemaining -= deltaSeconds
  if (walker.pauseRemaining > 0) return 0
  walker.pauseRemaining = 0
  walker.headingSign = -walker.headingSign
  return 0
}

function reachedEnd(walker: Walker) {
  const beyondStart = walker.distanceAlong <= 0 && walker.headingSign < 0
  const beyondEnd = walker.distanceAlong >= walker.travel.totalDistance && walker.headingSign > 0
  return beyondStart || beyondEnd
}

function pauseAtEnd(walker: Walker) {
  walker.distanceAlong = clampDistance(walker.distanceAlong, walker.travel.totalDistance)
  walker.pauseRemaining = PAUSE_SECONDS
  return 0
}

function advanceWalker(walker: Walker, deltaSeconds: number) {
  if (walker.pauseRemaining > 0) return resumeFromPause(walker, deltaSeconds)
  walker.distanceAlong += walker.headingSign * WALK_SPEED * deltaSeconds
  if (reachedEnd(walker)) return pauseAtEnd(walker)
  return WALK_SPEED
}

function createWalkers(travels: RouteTravel[], createAvatar: (outfit: Outfit) => Avatar) {
  const walkers: Walker[] = []
  const walkerCount = Math.min(WALKER_COUNT, travels.length)
  for (let index = 0; index < walkerCount; index++) {
    const travel = travels[Math.floor((index * travels.length) / walkerCount)]
    const startFraction = (index * START_FRACTION_STEP) % 1
    walkers.push({
      travel,
      avatar: createAvatar(seededOutfit(`townsfolk-${index}`)),
      distanceAlong: startFraction * travel.totalDistance,
      headingSign: index % 2 === 0 ? 1 : -1,
      pauseRemaining: 0,
    })
  }
  return walkers
}

export function createTownsfolk(options: {
  scene: Scene
  planet: Planet
  routes: PathRoute[]
  createAvatar: (outfit: Outfit) => Avatar
}) {
  const { scene, planet, routes, createAvatar } = options
  const travels = routes
    .filter((route) => route.directions.length >= MINIMUM_ROUTE_DIRECTIONS)
    .map(buildTravel)
  const walkers = travels.length === 0 ? [] : createWalkers(travels, createAvatar)
  for (const walker of walkers) scene.add(walker.avatar.object)

  function updateWalker(walker: Walker, frame: Frame) {
    const horizontalSpeed = advanceWalker(walker, frame.deltaSeconds)
    const placed = placeAlong(poseAlong(walker.travel, walker.distanceAlong, walker.headingSign), planet)
    if (placed.position.distanceTo(frame.playerPosition) > VISIBLE_DISTANCE) {
      walker.avatar.object.visible = false
      return
    }
    walker.avatar.object.visible = true
    walker.avatar.object.position.copy(placed.position)
    walker.avatar.object.quaternion.copy(placed.quaternion)
    walker.avatar.update({ deltaSeconds: frame.deltaSeconds, horizontalSpeed, inAir: false })
  }

  function update(frame: Frame) {
    for (const walker of walkers) updateWalker(walker, frame)
  }

  return { update }
}
