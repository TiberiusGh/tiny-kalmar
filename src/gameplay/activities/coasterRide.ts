import type { Vector3 } from 'three'
import type { Avatar } from '../../character/avatar'
import { orientationFrom, type CharacterState } from '../../character/controller'
import type { MovementInput } from '../../input/keyboard'
import type { RollerCoasterTrain } from '../../kalmar/world/rides/rollerCoasterRide'
import type { InteractionPoint } from '../interactions'
import { placeCharacter } from './rideMotion'

export const PLAYER_SEAT_INDEX = 2
const BOARDING_RADIUS = 1.4

type Stage = 'idle' | 'waiting' | 'riding'

function isMoving(movement: MovementInput) {
  return movement.forward !== 0 || movement.right !== 0 || movement.jumpRequested
}

export function createCoasterRide(options: {
  coaster: RollerCoasterTrain
  avatar: Avatar
  teleport: (target: Vector3) => void
  announce: (activity: 'sit' | 'stand') => void
}) {
  const { coaster } = options
  let stage: Stage = 'idle'
  let lapsAtBoarding = 0

  function seatPlayer() {
    stage = 'riding'
    lapsAtBoarding = coaster.lapsCompleted()
    options.avatar.setSeated(true)
    options.announce('sit')
  }

  function stepOff(character: CharacterState) {
    stage = 'idle'
    options.avatar.setSeated(false)
    options.announce('stand')
    placeCharacter(options.teleport, character, coaster.exitPosition, coaster.exitFacing)
  }

  function waitForTrain(movement: MovementInput) {
    if (isMoving(movement)) {
      stage = 'idle'
      return
    }
    if (coaster.isDwelling()) seatPlayer()
  }

  function ride(character: CharacterState) {
    const hasCompletedLap = coaster.lapsCompleted() > lapsAtBoarding
    if (hasCompletedLap && coaster.isDwelling()) return stepOff(character)
    const seat = coaster.seats[PLAYER_SEAT_INDEX]
    placeCharacter(options.teleport, character, seat.position, seat.forward)
    character.quaternion.copy(orientationFrom(seat.forward, seat.up))
  }

  function update(frame: { character: CharacterState; movement: MovementInput }) {
    if (stage === 'waiting') waitForTrain(frame.movement)
    if (stage === 'riding') ride(frame.character)
  }

  const interactionPoint: InteractionPoint = {
    position: coaster.boardingPosition,
    radius: BOARDING_RADIUS,
    label: { sv: 'Åk Äppelmasken', en: 'Ride Äppelmasken' },
    onActivate: () => {
      if (stage === 'idle') stage = 'waiting'
    },
  }

  return { interactionPoint, update, isRiding: () => stage === 'riding', isWaiting: () => stage === 'waiting' }
}
