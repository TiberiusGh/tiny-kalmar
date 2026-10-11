import { Matrix4, Vector3, type Group, type Scene } from 'three'
import { orientationFrom, type CharacterState } from '../../character/controller'
import { pockets } from '../../kalmar/world/layout'
import { placementMapping } from '../../kalmar/world/globe'
import { placeDirection } from '../../kalmar/world/places'
import type { Planet } from '../../planet/planet'
import type { Localized } from '../../i18n'
import type { InteractionPoint } from '../interactions'
import { createFerryBoat } from './ferryBoat'
import { ferryPosition } from './ferryPath'

const RIDE_SECONDS = 6
const TERMINAL_RADIUS = 1.6
const PASSENGER_HEIGHT = 0.05
const LOOK_AHEAD_PROGRESS = 0.02
const LANDING_HEIGHT = 0.3

interface Terminal {
  position: Vector3
  label: Localized
}

interface Ride {
  from: Terminal
  to: Terminal
  elapsedSeconds: number
}

export function createFerryRide(options: { scene: Scene; planet: Planet; teleport: (target: Vector3) => void }) {
  const boat: Group = createFerryBoat()
  options.scene.add(boat)

  const kalmarTerminal: Terminal = {
    position: options.planet.surfacePosition(placeDirection('Kajen')),
    label: { sv: 'Ta båten till Öland', en: 'Take the boat to Öland' },
  }
  const olandTerminal: Terminal = {
    position: options.planet.surfacePosition(placementMapping(pockets.farjestaden).directionAt([-4.4, 0.2])),
    label: { sv: 'Ta båten till Kalmar', en: 'Take the boat to Kalmar' },
  }
  let ride: Ride | undefined

  function board(from: Terminal, to: Terminal) {
    ride = { from, to, elapsedSeconds: 0 }
    boat.visible = true
  }

  function land(character: CharacterState, destination: Terminal) {
    const up = destination.position.clone().normalize()
    const landing = destination.position.clone().addScaledVector(up, LANDING_HEIGHT)
    options.teleport(landing)
    character.position.copy(landing)
    boat.visible = false
    ride = undefined
  }

  function sail(character: CharacterState, currentRide: Ride) {
    const progress = currentRide.elapsedSeconds / RIDE_SECONDS
    const position = ferryPosition(currentRide.from.position, currentRide.to.position, progress)
    const ahead = ferryPosition(currentRide.from.position, currentRide.to.position, Math.min(1, progress + LOOK_AHEAD_PROGRESS))
    const up = position.clone().normalize()
    const forward = ahead.sub(position)
    forward.addScaledVector(up, -forward.dot(up)).normalize()
    boat.position.copy(position)
    boat.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(forward, up, new Vector3().crossVectors(forward, up)))
    const passenger = position.clone().addScaledVector(up, PASSENGER_HEIGHT)
    options.teleport(passenger)
    character.position.copy(passenger)
    character.up.copy(up)
    character.quaternion.copy(orientationFrom(forward, up))
    character.horizontalSpeed = 0
    character.inAir = false
  }

  function update(frame: { deltaSeconds: number; character: CharacterState }) {
    if (!ride) return
    ride.elapsedSeconds += frame.deltaSeconds
    if (ride.elapsedSeconds >= RIDE_SECONDS) return land(frame.character, ride.to)
    sail(frame.character, ride)
  }

  const interactionPoints: InteractionPoint[] = [
    { position: kalmarTerminal.position, radius: TERMINAL_RADIUS, label: kalmarTerminal.label, onActivate: () => board(kalmarTerminal, olandTerminal) },
    { position: olandTerminal.position, radius: TERMINAL_RADIUS, label: olandTerminal.label, onActivate: () => board(olandTerminal, kalmarTerminal) },
  ]

  return { interactionPoints, update, isRiding: () => ride !== undefined }
}
