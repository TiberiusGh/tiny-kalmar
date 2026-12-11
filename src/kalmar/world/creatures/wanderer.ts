import { MathUtils } from 'three'
import { createSeededRandom } from '../../../world/seededRandom'
import type { UnitPoint } from '../../sphericalGeometry'
import type { Obstacle, Pasture } from './pasture'

export type RestActivity = 'grazing' | 'looking' | 'standing' | 'sitting'
export type Activity = RestActivity | 'walking'

export interface RestOption {
  activity: RestActivity
  weight: number
  minimumSeconds: number
  maximumSeconds: number
}

export interface Temperament {
  walkSpeed: number
  turnRate: number
  radius: number
  route: 'roam' | 'pace'
  destinationDistance: { minimum: number; maximum: number }
  rests: RestOption[]
  restChance: number
}

export interface WandererState {
  point: UnitPoint
  heading: number
  activity: Activity
  speed: number
  walkedDistance: number
  headLowering: number
  headYaw: number
  legLifted: boolean
}

export interface WandererOptions {
  pasture: Pasture
  obstacles: Obstacle[]
  neighbours: () => UnitPoint[]
  separation: number
  start: UnitPoint
  heading: number
  seed: number
  temperament: Temperament
}

export interface Wanderer {
  state: WandererState
  update(deltaSeconds: number): void
}

export const HARD_SEPARATION_FRACTION = 0.75
const DESTINATION_ATTEMPTS = 12
const ARRIVAL_DISTANCE = 0.1
const PATH_SAMPLE_SPACING = 0.1
const MINIMUM_SPEED_FRACTION = 0.3
const BLOCKED_REST_SECONDS = { minimum: 0.8, maximum: 2 }
const INITIAL_REST_SECONDS = { minimum: 0.5, maximum: 4 }
const HEAD_LOWERING_RATE = 1.4
const HEAD_YAW_RATE = 1.6
const YAW_RETARGET_SECONDS = { minimum: 1, maximum: 2.4 }
const YAW_RANGE_BY_ACTIVITY: Record<Activity, number> = { walking: 0, standing: 0, grazing: 0.25, looking: 0.9, sitting: 0.5 }
const PACE_ACROSS_JITTER = 0.15
const PACE_END_MARGIN = 0.1
const TURN_IN_PLACE_ANGLE = 0.5

function wrapAngle(angle: number) {
  return Math.atan2(Math.sin(angle), Math.cos(angle))
}

function distanceBetween(from: UnitPoint, to: UnitPoint) {
  return Math.hypot(to[0] - from[0], to[1] - from[1])
}

function moveToward(current: number, target: number, rate: number, deltaSeconds: number) {
  return current + MathUtils.clamp(target - current, -rate * deltaSeconds, rate * deltaSeconds)
}

function paceEnds(pasture: Pasture, radius: number): [UnitPoint, UnitPoint] {
  const [east, north] = pasture.centre
  if (pasture.halfEast >= pasture.halfNorth) {
    const reach = pasture.halfEast - radius - PACE_END_MARGIN
    return [
      [east - reach, north],
      [east + reach, north],
    ]
  }
  const reach = pasture.halfNorth - radius - PACE_END_MARGIN
  return [
    [east, north - reach],
    [east, north + reach],
  ]
}

export function createWanderer(options: WandererOptions): Wanderer {
  const { pasture, obstacles, neighbours, separation, temperament } = options
  const random = createSeededRandom(options.seed)
  const ends = paceEnds(pasture, temperament.radius)
  const state: WandererState = {
    point: [...options.start],
    heading: options.heading,
    activity: 'standing',
    speed: 0,
    walkedDistance: 0,
    headLowering: 0,
    headYaw: 0,
    legLifted: false,
  }
  let destination: UnitPoint = options.start
  let secondsLeft = random.range(INITIAL_REST_SECONDS.minimum, INITIAL_REST_SECONDS.maximum)
  let yawTarget = 0
  let secondsUntilYawRetarget = 0

  function isClear(point: UnitPoint) {
    if (pasture.depthInside(point) < temperament.radius) return false
    return obstacles.every((obstacle) => obstacle.distanceFrom(point) >= temperament.radius)
  }

  function isFreeOfNeighbours(candidate: UnitPoint) {
    return neighbours().every((neighbour) => {
      const candidateDistance = distanceBetween(candidate, neighbour)
      return candidateDistance >= separation * HARD_SEPARATION_FRACTION || candidateDistance >= distanceBetween(state.point, neighbour)
    })
  }

  function isFarFromNeighbours(point: UnitPoint) {
    return neighbours().every((neighbour) => distanceBetween(point, neighbour) >= separation)
  }

  function isPathClear(from: UnitPoint, to: UnitPoint) {
    const sampleCount = Math.ceil(distanceBetween(from, to) / PATH_SAMPLE_SPACING)
    for (let sample = 1; sample <= sampleCount; sample++) {
      const fraction = sample / sampleCount
      if (!isClear([from[0] + (to[0] - from[0]) * fraction, from[1] + (to[1] - from[1]) * fraction])) return false
    }
    return true
  }

  function roamingDestination(): UnitPoint | null {
    const { minimum, maximum } = temperament.destinationDistance
    for (let attempt = 0; attempt < DESTINATION_ATTEMPTS; attempt++) {
      const angle = random.range(0, Math.PI * 2)
      const distance = random.range(minimum, maximum)
      const candidate: UnitPoint = [state.point[0] + Math.cos(angle) * distance, state.point[1] + Math.sin(angle) * distance]
      if (isClear(candidate) && isFarFromNeighbours(candidate) && isPathClear(state.point, candidate)) return candidate
    }
    return null
  }

  function pacingDestination(): UnitPoint | null {
    const farthestEnd = ends.reduce((best, end) => (distanceBetween(state.point, end) > distanceBetween(state.point, best) ? end : best))
    const acrossOffset = random.range(-PACE_ACROSS_JITTER, PACE_ACROSS_JITTER)
    const jittered: UnitPoint =
      pasture.halfEast >= pasture.halfNorth ? [farthestEnd[0], farthestEnd[1] + acrossOffset] : [farthestEnd[0] + acrossOffset, farthestEnd[1]]
    return [jittered, farthestEnd].find((candidate) => isClear(candidate) && isPathClear(state.point, candidate)) ?? null
  }

  function pickRest() {
    const totalWeight = temperament.rests.reduce((total, rest) => total + rest.weight, 0)
    let remaining = random.next() * totalWeight
    for (const rest of temperament.rests) {
      remaining -= rest.weight
      if (remaining <= 0) return rest
    }
    return temperament.rests[temperament.rests.length - 1]
  }

  function startResting(seconds?: number) {
    const rest = pickRest()
    state.activity = rest.activity
    secondsLeft = seconds ?? random.range(rest.minimumSeconds, rest.maximumSeconds)
    state.legLifted = random.next() < 0.5
    secondsUntilYawRetarget = 0
  }

  function startBlockedRest() {
    startResting(random.range(BLOCKED_REST_SECONDS.minimum, BLOCKED_REST_SECONDS.maximum))
  }

  function startWalking() {
    const chosen = temperament.route === 'pace' ? pacingDestination() : roamingDestination()
    if (!chosen) return startBlockedRest()
    destination = chosen
    state.activity = 'walking'
  }

  function finishWalking() {
    if (random.next() < temperament.restChance) return startResting()
    startWalking()
  }

  function walk(deltaSeconds: number) {
    const remainingDistance = distanceBetween(state.point, destination)
    if (remainingDistance < ARRIVAL_DISTANCE) return finishWalking()
    const desiredHeading = Math.atan2(destination[1] - state.point[1], destination[0] - state.point[0])
    const maximumTurn = temperament.turnRate * deltaSeconds
    state.heading = wrapAngle(state.heading + MathUtils.clamp(wrapAngle(desiredHeading - state.heading), -maximumTurn, maximumTurn))
    const speedFraction = Math.max(MINIMUM_SPEED_FRACTION, Math.cos(wrapAngle(desiredHeading - state.heading)))
    const stepLength = Math.min(temperament.walkSpeed * speedFraction * deltaSeconds, remainingDistance)
    const candidate: UnitPoint = [state.point[0] + Math.cos(state.heading) * stepLength, state.point[1] + Math.sin(state.heading) * stepLength]
    if (!isClear(candidate) || !isFreeOfNeighbours(candidate)) {
      if (Math.abs(wrapAngle(desiredHeading - state.heading)) > TURN_IN_PLACE_ANGLE) return
      return startBlockedRest()
    }
    state.point = candidate
    state.speed = stepLength / deltaSeconds
    state.walkedDistance += stepLength
  }

  function rest(deltaSeconds: number) {
    secondsLeft -= deltaSeconds
    if (secondsLeft <= 0) startWalking()
  }

  function retargetYaw(deltaSeconds: number) {
    secondsUntilYawRetarget -= deltaSeconds
    if (secondsUntilYawRetarget > 0) return
    const range = YAW_RANGE_BY_ACTIVITY[state.activity]
    yawTarget = random.range(-range, range)
    secondsUntilYawRetarget = random.range(YAW_RETARGET_SECONDS.minimum, YAW_RETARGET_SECONDS.maximum)
  }

  function animateHead(deltaSeconds: number) {
    retargetYaw(deltaSeconds)
    const loweringTarget = state.activity === 'grazing' ? 1 : 0
    state.headLowering = moveToward(state.headLowering, loweringTarget, HEAD_LOWERING_RATE, deltaSeconds)
    state.headYaw = moveToward(state.headYaw, state.activity === 'walking' ? 0 : yawTarget, HEAD_YAW_RATE, deltaSeconds)
  }

  return {
    state,
    update(deltaSeconds) {
      state.speed = 0
      if (state.activity === 'walking') walk(deltaSeconds)
      else rest(deltaSeconds)
      animateHead(deltaSeconds)
    },
  }
}
