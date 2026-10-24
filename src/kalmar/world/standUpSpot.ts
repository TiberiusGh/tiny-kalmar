import { Vector3 } from 'three'
import type { Collider } from '../../physics/collider'
import type { BenchSeat } from './benchSeats'

interface StandUpCandidate {
  direction: Vector3
  clearOfBench: number
  distance: number
}

const LOW_PROBE_HEIGHT = 0.25
const HIGH_PROBE_HEIGHT = 0.7
const BODY_RADIUS = 0.24
const BODY_PROBE_DIRECTIONS = 8
const STAND_UP_LIFT = 0.1

function candidatesAround(seat: BenchSeat) {
  const up = seat.position.clone().normalize()
  const forward = seat.facing.clone().addScaledVector(up, -seat.facing.dot(up)).normalize()
  const side = forward.clone().cross(up)
  const candidates: StandUpCandidate[] = [
    { direction: forward, clearOfBench: 0.3, distance: 0.6 },
    { direction: forward, clearOfBench: 0.3, distance: 0.45 },
    { direction: side, clearOfBench: 0.6, distance: 0.9 },
    { direction: side.clone().negate(), clearOfBench: 0.6, distance: 0.9 },
    { direction: forward.clone().negate(), clearOfBench: 0.35, distance: 0.7 },
  ]
  return { up, candidates }
}

function isPathClear(collider: Collider, start: Vector3, direction: Vector3, length: number) {
  return collider.raycastFirst(start, direction, length) === null
}

function hasRoomForBody(collider: Collider, centre: Vector3, up: Vector3, forward: Vector3) {
  for (let index = 0; index < BODY_PROBE_DIRECTIONS; index++) {
    const direction = forward.clone().applyAxisAngle(up, (index / BODY_PROBE_DIRECTIONS) * Math.PI * 2)
    if (!isPathClear(collider, centre, direction, BODY_RADIUS)) return false
  }
  return true
}

function isClearCandidate(collider: Collider, seat: BenchSeat, up: Vector3, candidate: StandUpCandidate) {
  for (const height of [LOW_PROBE_HEIGHT, HIGH_PROBE_HEIGHT]) {
    const start = seat.position.clone().addScaledVector(up, height).addScaledVector(candidate.direction, candidate.clearOfBench)
    if (!isPathClear(collider, start, candidate.direction, candidate.distance - candidate.clearOfBench + BODY_RADIUS)) return false
    const spot = seat.position.clone().addScaledVector(up, height).addScaledVector(candidate.direction, candidate.distance)
    if (!hasRoomForBody(collider, spot, up, candidate.direction)) return false
  }
  return true
}

export function standUpSpot(collider: Collider, seat: BenchSeat) {
  const { up, candidates } = candidatesAround(seat)
  const clear = candidates.find((candidate) => isClearCandidate(collider, seat, up, candidate))
  if (!clear) return null
  return seat.position.clone().addScaledVector(clear.direction, clear.distance).addScaledVector(up, STAND_UP_LIFT)
}
