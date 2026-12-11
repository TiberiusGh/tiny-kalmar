import { DoubleSide, Ray, Vector3 } from 'three'
import { LAND_TOP_RADIUS, SEA_RADIUS } from '../kalmar/projection'
import { standingPositionOn } from '../kalmar/world/standing'
import type { Collider } from '../physics/collider'
import { STEP_UP_HEIGHT } from '../character/controller'

export interface RouteClearance {
  startingFloor(direction: Vector3): number
  floorNear(direction: Vector3, level: number): number
  gapAt(direction: Vector3, feetRadius: number): number
}

export interface ClearedRoute {
  directions: Vector3[]
  feetRadii: number[]
  leftRoom: number[]
  rightRoom: number[]
}

export const WALKER_BODY_RADIUS = 0.22
export const WALKER_BODY_HEIGHTS = [STEP_UP_HEIGHT + WALKER_BODY_RADIUS, 0.75, 1]
const FLOOR_SEARCH_ABOVE_LAND = 4
const MAXIMUM_STEP_DOWN = 0.3
const CLEARANCE_SPACING = 0.2
const MAXIMUM_CENTRE_SHIFT = 0.6
const MINIMUM_SCAN_STEP = 0.03
const SAME_LEVEL_TOLERANCE = 0.15
const SHIFT_HOLD_SAMPLES = 3
const PREFERRED_MARGIN = 0.1
const MINIMUM_ROUTE_SAMPLES = 2
const SHIFT_BLEND_SAMPLES = 2

export function routeClearance(collider: Collider, groundAt: (direction: Vector3) => Vector3): RouteClearance {
  const ray = new Ray()

  function floorsAt(direction: Vector3) {
    const up = direction.clone().normalize()
    ray.set(up.clone().multiplyScalar(LAND_TOP_RADIUS + FLOOR_SEARCH_ABOVE_LAND), up.clone().negate())
    return collider.bvh.raycast(ray, DoubleSide).map((hit) => hit.point.length())
  }

  return {
    startingFloor: (direction) => standingPositionOn(collider, groundAt, direction).length(),
    floorNear(direction, level) {
      const floors = floorsAt(direction)
      if (floors.length === 0) return groundAt(direction).length()
      const withinStep = floors.filter((floor) => floor <= level + STEP_UP_HEIGHT && floor >= level - MAXIMUM_STEP_DOWN)
      if (withinStep.length > 0) return Math.max(...withinStep)
      return floors.reduce((nearest, floor) => (Math.abs(floor - level) < Math.abs(nearest - level) ? floor : nearest))
    },
    gapAt(direction, feetRadius) {
      const up = direction.clone().normalize()
      const nearest = Math.min(
        ...WALKER_BODY_HEIGHTS.map((height) => collider.bvh.closestPointToPoint(up.clone().multiplyScalar(feetRadius + height))!.distance),
      )
      return nearest - WALKER_BODY_RADIUS
    },
  }
}

function densifiedForClearance(directions: Vector3[]) {
  const dense: Vector3[] = []
  directions.slice(0, -1).forEach((from, index) => {
    const to = directions[index + 1]
    const steps = Math.max(1, Math.ceil((from.angleTo(to) * SEA_RADIUS) / CLEARANCE_SPACING))
    for (let step = 0; step < steps; step++)
      dense.push(
        from
          .clone()
          .lerp(to, step / steps)
          .normalize(),
      )
  })
  return [...dense, directions[directions.length - 1].clone()]
}

function rightOf(directions: Vector3[], index: number) {
  const before = directions[Math.max(0, index - 1)]
  const after = directions[Math.min(directions.length - 1, index + 1)]
  const up = directions[index]
  const tangent = after.clone().sub(before)
  tangent.addScaledVector(up, -tangent.dot(up)).normalize()
  return new Vector3().crossVectors(tangent, up).normalize()
}

function offsetDirection(direction: Vector3, right: Vector3, offset: number) {
  return direction
    .clone()
    .addScaledVector(right, offset / SEA_RADIUS)
    .normalize()
}

function continuousFloors(clearance: RouteClearance, directions: Vector3[]) {
  const floors = [clearance.startingFloor(directions[0])]
  for (let index = 1; index < directions.length; index++) floors.push(clearance.floorNear(directions[index], floors[index - 1]))
  return floors
}

function bodyAtLevel(clearance: RouteClearance, direction: Vector3, level: number, margin = 0) {
  const floor = clearance.floorNear(direction, level)
  const gap = clearance.gapAt(direction, floor) - margin
  return { fits: Math.abs(floor - level) <= SAME_LEVEL_TOLERANCE && gap >= 0, gap }
}

function freeReach(clearance: RouteClearance, direction: Vector3, side: Vector3, level: number, maximum: number) {
  let reach = 0
  while (reach < maximum) {
    const body = bodyAtLevel(clearance, offsetDirection(direction, side, reach), level, PREFERRED_MARGIN)
    if (!body.fits) return Math.max(0, reach - MINIMUM_SCAN_STEP)
    reach += Math.max(body.gap, MINIMUM_SCAN_STEP)
  }
  return maximum
}

function nearestFittingShift(clearance: RouteClearance, direction: Vector3, right: Vector3, level: number, margin: number) {
  if (bodyAtLevel(clearance, direction, level, margin).fits) return 0
  for (let distance = MINIMUM_SCAN_STEP; distance <= MAXIMUM_CENTRE_SHIFT; distance += MINIMUM_SCAN_STEP) {
    const shift = [distance, -distance].find((candidate) => bodyAtLevel(clearance, offsetDirection(direction, right, candidate), level, margin).fits)
    if (shift !== undefined) return shift
  }
  return null
}

function rawShift(clearance: RouteClearance, direction: Vector3, right: Vector3, level: number) {
  return nearestFittingShift(clearance, direction, right, level, PREFERRED_MARGIN) ?? nearestFittingShift(clearance, direction, right, level, 0) ?? 0
}

function withRoomyEnds<Sample>(samples: Sample[], isRoomy: (sample: Sample) => boolean) {
  let first = 0
  let last = samples.length - 1
  while (last - first + 1 > MINIMUM_ROUTE_SAMPLES && !isRoomy(samples[first])) first++
  while (last - first + 1 > MINIMUM_ROUTE_SAMPLES && !isRoomy(samples[last])) last--
  return samples.slice(first, last + 1)
}

export interface RouteEnd {
  direction: Vector3
  feetRadius: number
}

export function isStraightWalkClear(clearance: RouteClearance, from: RouteEnd, to: RouteEnd) {
  const steps = Math.max(1, Math.ceil((from.direction.angleTo(to.direction) * SEA_RADIUS) / CLEARANCE_SPACING))
  let level = from.feetRadius
  for (let step = 1; step <= steps; step++) {
    const direction = from.direction
      .clone()
      .lerp(to.direction, step / steps)
      .normalize()
    const floor = clearance.floorNear(direction, level)
    if (Math.abs(floor - level) > STEP_UP_HEIGHT) return false
    if (clearance.gapAt(direction, floor) < 0) return false
    level = floor
  }
  return Math.abs(level - to.feetRadius) <= STEP_UP_HEIGHT
}

function strongestNearby(shifts: number[], index: number) {
  const window = shifts.slice(Math.max(0, index - SHIFT_HOLD_SAMPLES), index + SHIFT_HOLD_SAMPLES + 1)
  return window.reduce((strongest, shift) => (Math.abs(shift) > Math.abs(strongest) ? shift : strongest), 0)
}

function averageNearby(shifts: number[], index: number) {
  const window = shifts.slice(Math.max(0, index - SHIFT_BLEND_SAMPLES), index + SHIFT_BLEND_SAMPLES + 1)
  return window.reduce((total, shift) => total + shift, 0) / window.length
}

function smoothedShifts(rawShifts: number[]) {
  const held = rawShifts.map((_, index) => strongestNearby(rawShifts, index))
  return held.map((_, index) => averageNearby(held, index))
}

export function* clearedRouteInSteps(directions: Vector3[], lateralLimit: number, clearance: RouteClearance): Generator<void, ClearedRoute> {
  const dense = densifiedForClearance(directions)
  const sides = dense.map((_, index) => rightOf(dense, index))
  const authoredFloors = continuousFloors(clearance, dense)
  const rawShifts: number[] = []
  for (let index = 0; index < dense.length; index++) {
    rawShifts.push(rawShift(clearance, dense[index], sides[index], authoredFloors[index]))
    yield
  }
  const smoothed = smoothedShifts(rawShifts)
  const fitsWithShift = (index: number, shift: number) => bodyAtLevel(clearance, offsetDirection(dense[index], sides[index], shift), authoredFloors[index]).fits
  const shifts = smoothed.map((shift, index) => (fitsWithShift(index, shift) ? shift : rawShifts[index]))
  const samples = dense.map((direction, index) => {
    const shiftedDirection = offsetDirection(direction, sides[index], shifts[index])
    return { direction: shiftedDirection, side: sides[index], feetRadius: clearance.floorNear(shiftedDirection, authoredFloors[index]) }
  })
  const kept = withRoomyEnds(samples, (sample) => bodyAtLevel(clearance, sample.direction, sample.feetRadius, PREFERRED_MARGIN).fits)
  const leftRoom: number[] = []
  const rightRoom: number[] = []
  for (const sample of kept) {
    leftRoom.push(freeReach(clearance, sample.direction, sample.side.clone().negate(), sample.feetRadius, lateralLimit))
    rightRoom.push(freeReach(clearance, sample.direction, sample.side, sample.feetRadius, lateralLimit))
    yield
  }
  return {
    directions: kept.map((sample) => sample.direction),
    feetRadii: kept.map((sample) => sample.feetRadius),
    leftRoom,
    rightRoom,
  }
}
