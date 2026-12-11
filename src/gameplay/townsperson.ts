import { MathUtils, Vector3 } from 'three'
import { SEA_RADIUS } from '../kalmar/projection'
import { createSeededRandom } from '../world/seededRandom'
import type { NodeDeparture, WalkGraph, WalkRoute } from './walkGraph'

export interface Townsperson {
  direction: Vector3
  feetRadius(): number
  forward: Vector3
  speed: number
  visitedNodes: Set<number>
  update(deltaSeconds: number, obstacles: Vector3[]): void
}

interface Leg {
  route: WalkRoute
  forwards: boolean
  endNode: number
  cruiseSpeed: number
  lateralShare: number
}

const MINIMUM_SPEED = 0.85
const MAXIMUM_SPEED = 1.3
const ACCELERATION = 2.5
const TURN_RATE = 3.2
const LOOK_TURN_RATE = 1.6
const LEAD_DISTANCE = 0.8
const ARRIVAL_DISTANCE = 0.2
const SLOWDOWN_DISTANCE = 0.8
const MINIMUM_SLOWDOWN = 0.25
const LATERAL_PREFERENCE_CHANCE = 0.75
const STOP_PAUSE_CHANCE = 0.35
const LONG_PAUSE_CHANCE = 0.2
const SHORT_PAUSE_SECONDS: [number, number] = [1.2, 3.5]
const LONG_PAUSE_SECONDS: [number, number] = [6, 10]
const LOOK_INTERVAL_SECONDS: [number, number] = [0.9, 2]
const LOOK_SWING = 1.3
const SEPARATION_DISTANCE = 1.5
const AHEAD_COSINE = 0.3
const MAXIMUM_PASSING_RADIANS = 1.05
const PERSONAL_SPACE = 0.6
const FULL_PASSING_ROOM = 0.35
const MAXIMUM_SETTLE_SECONDS = 1.5

function tangentTowards(from: Vector3, to: Vector3) {
  return to.clone().addScaledVector(from, -to.dot(from))
}

function signedAngle(from: Vector3, to: Vector3, up: Vector3) {
  return Math.atan2(new Vector3().crossVectors(from, to).dot(up), from.dot(to))
}

function segmentIndexAt(route: WalkRoute, distance: number) {
  const lastSegment = route.distances.length - 2
  for (let index = 0; index < lastSegment; index++) {
    if (distance <= route.distances[index + 1]) return index
  }
  return lastSegment
}

function centreAt(route: WalkRoute, distance: number) {
  const index = segmentIndexAt(route, distance)
  const span = route.distances[index + 1] - route.distances[index]
  const fraction = span < 1e-6 ? 0 : MathUtils.clamp((distance - route.distances[index]) / span, 0, 1)
  return route.directions[index]
    .clone()
    .lerp(route.directions[index + 1], fraction)
    .normalize()
}

function routeTangentAt(route: WalkRoute, distance: number, forwards: boolean, up: Vector3) {
  const index = segmentIndexAt(route, distance)
  const step = route.directions[index + 1]
    .clone()
    .sub(route.directions[index])
    .multiplyScalar(forwards ? 1 : -1)
  return tangentTowards(up, step).normalize()
}

function distanceAlongRoute(leg: Leg, progress: number) {
  return leg.forwards ? progress : leg.route.totalDistance - progress
}

function feetRadiusAt(route: WalkRoute, distance: number) {
  const index = segmentIndexAt(route, distance)
  const span = route.distances[index + 1] - route.distances[index]
  const fraction = span < 1e-6 ? 0 : MathUtils.clamp((distance - route.distances[index]) / span, 0, 1)
  return MathUtils.lerp(route.feetRadii[index], route.feetRadii[index + 1], fraction)
}

function targetAt(leg: Leg, progress: number) {
  const distance = distanceAlongRoute(leg, progress)
  const centre = centreAt(leg.route, distance)
  const tangent = routeTangentAt(leg.route, distance, leg.forwards, centre)
  const right = new Vector3().crossVectors(tangent, centre)
  return centre.addScaledVector(right, (leg.lateralShare * leg.route.lateralLimit) / SEA_RADIUS).normalize()
}

function passedStop(leg: Leg, fromProgress: number, toProgress: number) {
  return leg.route.stopDistances.some((stopDistance) => {
    const stopProgress = leg.forwards ? stopDistance : leg.route.totalDistance - stopDistance
    return stopProgress > fromProgress && stopProgress <= toProgress
  })
}

function move(direction: Vector3, forward: Vector3, distance: number) {
  const angle = distance / SEA_RADIUS
  const cosine = Math.cos(angle)
  const sine = Math.sin(angle)
  const movedDirection = direction.clone().multiplyScalar(cosine).addScaledVector(forward, sine)
  const movedForward = forward.clone().multiplyScalar(cosine).addScaledVector(direction, -sine)
  direction.copy(movedDirection).normalize()
  forward.copy(movedForward)
  forward.addScaledVector(direction, -forward.dot(direction)).normalize()
}

function turn(forward: Vector3, direction: Vector3, wantedForward: Vector3, maximumRadians: number) {
  const angle = signedAngle(forward, wantedForward, direction)
  forward.applyAxisAngle(direction, MathUtils.clamp(angle, -maximumRadians, maximumRadians))
  forward.addScaledVector(direction, -forward.dot(direction)).normalize()
}

function crowdingSlowdown(direction: Vector3, forward: Vector3, obstacles: Vector3[]) {
  let slowdown = 1
  for (const obstacle of obstacles) {
    if (obstacle === direction) continue
    const gap = direction.angleTo(obstacle) * SEA_RADIUS
    if (gap >= PERSONAL_SPACE) continue
    if (forward.dot(tangentTowards(direction, obstacle).normalize()) < AHEAD_COSINE) continue
    slowdown = Math.min(slowdown, gap / PERSONAL_SPACE)
  }
  return slowdown
}

function passingTurnRadians(direction: Vector3, wanted: Vector3, obstacles: Vector3[], route: WalkRoute) {
  let turnRadians = 0
  for (const obstacle of obstacles) {
    if (obstacle === direction) continue
    const gap = direction.angleTo(obstacle) * SEA_RADIUS
    if (gap >= SEPARATION_DISTANCE) continue
    const towardObstacle = tangentTowards(direction, obstacle).normalize()
    const aheadness = wanted.dot(towardObstacle)
    if (aheadness < AHEAD_COSINE) continue
    turnRadians += (1 - gap / SEPARATION_DISTANCE) * aheadness * MAXIMUM_PASSING_RADIANS
  }
  return Math.min(turnRadians, MAXIMUM_PASSING_RADIANS) * Math.min(1, route.lateralLimit / FULL_PASSING_ROOM)
}

export function createTownsperson(options: {
  graph: WalkGraph
  seed: number
  startRouteIndex: number
  startFraction: number
  floorNear: (direction: Vector3, level: number) => number
}): Townsperson {
  const { graph, seed, startRouteIndex, startFraction, floorNear } = options
  const random = createSeededRandom(seed)
  const visitedNodes = new Set<number>()
  let leg = legFrom(startRouteIndex, random.next() < 0.5)
  let progress = startFraction * leg.route.totalDistance
  let pendingPause = 0
  let pauseRemaining = 0
  let lookRemaining = 0
  let secondsSettling = 0
  let lookForward = new Vector3()
  const restingForward = new Vector3()
  const direction = targetAt(leg, progress)
  const forward = routeTangentAt(leg.route, distanceAlongRoute(leg, progress), leg.forwards, direction)
  let level = floorNear(direction, feetRadiusAt(leg.route, distanceAlongRoute(leg, progress)))

  function legFrom(routeIndex: number, forwards: boolean): Leg {
    const route = graph.routes[routeIndex]
    const side = random.next() < LATERAL_PREFERENCE_CHANCE ? 1 : -1
    return {
      route,
      forwards,
      endNode: forwards ? route.endNode : route.startNode,
      cruiseSpeed: random.range(MINIMUM_SPEED, MAXIMUM_SPEED),
      lateralShare: side * random.range(0.2, 1),
    }
  }

  function pickDeparture(departures: NodeDeparture[]) {
    const others = departures.filter((departure) => graph.routes[departure.routeIndex] !== leg.route)
    return random.pick(others.length > 0 ? others : departures)
  }

  function beginNextLeg() {
    const departure = pickDeparture(graph.nodeDepartures[leg.endNode])
    leg = legFrom(departure.routeIndex, departure.fromStart)
    progress = 0
  }

  function pauseSeconds() {
    const [minimum, maximum] = random.next() < LONG_PAUSE_CHANCE ? LONG_PAUSE_SECONDS : SHORT_PAUSE_SECONDS
    return random.range(minimum, maximum)
  }

  function advanceTarget(deltaSeconds: number) {
    const previousProgress = progress
    progress = Math.min(leg.route.totalDistance, progress + leg.cruiseSpeed * deltaSeconds)
    if (progress >= leg.route.totalDistance) pendingPause = pauseSeconds()
    else if (passedStop(leg, previousProgress, progress) && random.next() < STOP_PAUSE_CHANCE) pendingPause = pauseSeconds()
  }

  function gapToTarget() {
    return direction.angleTo(targetAt(leg, progress)) * SEA_RADIUS
  }

  function lookAround(deltaSeconds: number) {
    lookRemaining -= deltaSeconds
    if (lookRemaining <= 0) {
      lookRemaining = random.range(...LOOK_INTERVAL_SECONDS)
      lookForward = tangentTowards(direction, restingForward).normalize().applyAxisAngle(direction, random.range(-LOOK_SWING, LOOK_SWING))
    }
    turn(forward, direction, lookForward, LOOK_TURN_RATE * deltaSeconds)
  }

  function finishPause() {
    if (progress < leg.route.totalDistance) return
    visitedNodes.add(leg.endNode)
    beginNextLeg()
  }

  function pause(deltaSeconds: number) {
    pauseRemaining -= deltaSeconds
    lookAround(deltaSeconds)
    if (pauseRemaining <= 0) finishPause()
  }

  function arrivalSlowdown() {
    if (pendingPause === 0) return 1
    return MathUtils.clamp(gapToTarget() / SLOWDOWN_DISTANCE, MINIMUM_SLOWDOWN, 1)
  }

  function approachTarget(deltaSeconds: number, obstacles: Vector3[]) {
    const wanted = tangentTowards(direction, targetAt(leg, progress)).normalize()
    wanted.applyAxisAngle(direction, -passingTurnRadians(direction, wanted, obstacles, leg.route))
    turn(forward, direction, wanted, TURN_RATE * deltaSeconds)
    const alignment = Math.max(0, Math.cos(signedAngle(forward, wanted, direction)))
    const wantedSpeed = leg.cruiseSpeed * alignment * alignment * arrivalSlowdown() * crowdingSlowdown(direction, forward, obstacles)
    const speedStep = ACCELERATION * deltaSeconds
    person.speed += MathUtils.clamp(wantedSpeed - person.speed, -speedStep, speedStep)
    move(direction, forward, person.speed * deltaSeconds)
  }

  function hasArrived(deltaSeconds: number) {
    if (pendingPause === 0) return false
    const gap = gapToTarget()
    secondsSettling = gap < SLOWDOWN_DISTANCE ? secondsSettling + deltaSeconds : 0
    return gap < ARRIVAL_DISTANCE || secondsSettling > MAXIMUM_SETTLE_SECONDS
  }

  function beginPause() {
    restingForward.copy(forward)
    pauseRemaining = pendingPause
    pendingPause = 0
    lookRemaining = 0
    secondsSettling = 0
  }

  function update(deltaSeconds: number, obstacles: Vector3[]) {
    if (pauseRemaining > 0) {
      person.speed = 0
      return pause(deltaSeconds)
    }
    const gap = gapToTarget()
    if (pendingPause === 0 && gap < LEAD_DISTANCE) advanceTarget(deltaSeconds)
    approachTarget(deltaSeconds, obstacles)
    level = floorNear(direction, level)
    if (hasArrived(deltaSeconds)) beginPause()
  }

  function feetRadius() {
    return level
  }

  const person: Townsperson = { direction, feetRadius, forward, speed: 0, visitedNodes, update }
  return person
}
