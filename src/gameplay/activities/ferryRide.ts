import { Vector3 } from 'three'
import type { Avatar } from '../../character/avatar'
import { orientationFrom, type CharacterState } from '../../character/controller'
import { SEA_RADIUS } from '../../kalmar/projection'
import type { ActivityName } from '../../network/protocol'
import type { InteractionPoint } from '../interactions'
import { badetJetty, ferryDirectionAt, ferryRouteLength, olandJetty, type Jetty } from './ferryRoute'

const RIDE_SECONDS = 12
const JETTY_INTERACTION_RADIUS = 1.4
const SEAT_BELOW_WATERLINE = 0.12
const LOOK_UNITS = 0.4
const LANDING_LIFT = 0.1

interface Ride {
  destination: Jetty
  isReversed: boolean
  elapsedSeconds: number
}

function smoothedProgress(progress: number) {
  const smooth = progress * progress * (3 - 2 * progress)
  return (progress + smooth) / 2
}

function travelDirection(from: Vector3, to: Vector3) {
  const up = from.clone().normalize()
  const travel = to.clone().sub(from)
  return travel.addScaledVector(up, -travel.dot(up)).normalize()
}

export function createFerryRide(options: { avatar: Avatar; teleport: (target: Vector3) => void; announce: (activity: ActivityName) => void }) {
  let ride: Ride | undefined

  function board(destination: Jetty, isReversed: boolean) {
    ride = { destination, isReversed, elapsedSeconds: 0 }
    options.avatar.setRowing(true)
    options.announce('rowing')
  }

  function place(character: CharacterState, position: Vector3, facing: Vector3) {
    const up = position.clone().normalize()
    options.teleport(position)
    character.position.copy(position)
    character.up.copy(up)
    character.quaternion.copy(orientationFrom(facing, up))
    character.horizontalSpeed = 0
    character.inAir = false
  }

  function land(character: CharacterState, destination: Jetty) {
    options.avatar.setRowing(false)
    options.announce('stopRowing')
    place(character, destination.landingPosition.clone().addScaledVector(destination.landingPosition.clone().normalize(), LANDING_LIFT), destination.landingFacing)
    ride = undefined
  }

  function fractionAt(currentRide: Ride, progress: number) {
    return currentRide.isReversed ? 1 - progress : progress
  }

  function sail(character: CharacterState, currentRide: Ride) {
    const progress = smoothedProgress(currentRide.elapsedSeconds / RIDE_SECONDS)
    const lookProgress = LOOK_UNITS / ferryRouteLength
    const here = ferryDirectionAt(fractionAt(currentRide, progress))
    const behind = ferryDirectionAt(fractionAt(currentRide, Math.max(0, progress - lookProgress)))
    const ahead = ferryDirectionAt(fractionAt(currentRide, Math.min(1, progress + lookProgress)))
    const bow = travelDirection(behind, ahead)
    place(character, here.clone().multiplyScalar(SEA_RADIUS - SEAT_BELOW_WATERLINE), bow.negate())
  }

  function update(frame: { deltaSeconds: number; character: CharacterState }) {
    if (!ride) return
    ride.elapsedSeconds += frame.deltaSeconds
    if (ride.elapsedSeconds >= RIDE_SECONDS) return land(frame.character, ride.destination)
    sail(frame.character, ride)
  }

  const interactionPoints: InteractionPoint[] = [
    { position: badetJetty.endPosition, radius: JETTY_INTERACTION_RADIUS, label: { sv: 'Ro till Öland', en: 'Row to Öland' }, onActivate: () => board(olandJetty, false) },
    { position: olandJetty.endPosition, radius: JETTY_INTERACTION_RADIUS, label: { sv: 'Ro till fastlandet', en: 'Row to the mainland' }, onActivate: () => board(badetJetty, true) },
  ]

  return { interactionPoints, update, isRiding: () => ride !== undefined }
}
