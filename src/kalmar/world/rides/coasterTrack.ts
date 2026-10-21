import { HIGHEST_HEIGHT, LIFT_END_DISTANCE, LIFT_START_DISTANCE, TRACK_LENGTH, trackPoseAt, wrappedDistance } from '../pockets/farjestaden/appelmaskenTrack'
import { STATION_STOP_DISTANCE } from '../pockets/farjestaden/rollerCoaster'

export const DWELL_SECONDS = 5
const LIFT_SPEED = 0.45
const SLOWEST_SPEED = 0.6
const GRAVITY_PULL = 0.9
const BRAKE_DISTANCE = 1.4
const CREEP_SPEED = 0.2

export function speedAtHeight(height: number) {
  return Math.sqrt(SLOWEST_SPEED ** 2 + 2 * GRAVITY_PULL * (HIGHEST_HEIGHT - height))
}

function isOnLift(distance: number) {
  return distance >= LIFT_START_DISTANCE && distance <= LIFT_END_DISTANCE
}

function speedAfterLeaving(travelled: number) {
  const leadDistance = wrappedDistance(STATION_STOP_DISTANCE + travelled)
  if (travelled < LIFT_START_DISTANCE - STATION_STOP_DISTANCE || isOnLift(leadDistance)) return LIFT_SPEED
  const freeSpeed = speedAtHeight(trackPoseAt(leadDistance).height)
  const distanceToStop = TRACK_LENGTH - travelled
  if (distanceToStop > BRAKE_DISTANCE) return freeSpeed
  return CREEP_SPEED + (freeSpeed - CREEP_SPEED) * (distanceToStop / BRAKE_DISTANCE)
}

export function createTrainMotion() {
  let dwellRemaining = DWELL_SECONDS
  let travelled = 0
  let lapsCompleted = 0

  function arrive() {
    travelled = 0
    dwellRemaining = DWELL_SECONDS
    lapsCompleted += 1
  }

  function update(deltaSeconds: number) {
    if (dwellRemaining > 0) {
      dwellRemaining -= deltaSeconds
      return
    }
    const step = speedAfterLeaving(travelled) * deltaSeconds
    if (travelled + step >= TRACK_LENGTH) return arrive()
    travelled += step
  }

  return {
    update,
    leadDistance: () => wrappedDistance(STATION_STOP_DISTANCE + travelled),
    isDwelling: () => dwellRemaining > 0,
    lapsCompleted: () => lapsCompleted,
  }
}
