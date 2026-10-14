import { Group, type Vector3 } from 'three'
import { SEA_RADIUS } from '../../projection'
import { placementMapping } from '../globe'
import { pockets } from '../layout'
import { createFerrisWheel } from './ferrisWheelRide'
import { createRollerCoasterTrain } from './rollerCoasterRide'

export interface RideFrame {
  elapsedSeconds: number
  deltaSeconds: number
  characterPosition?: Vector3
}

const MAXIMUM_STEP_SECONDS = 0.1
const VIEW_HORIZON_RADIANS = 1.3

export function createRides() {
  const pocket = pockets.farjestaden
  const mapping = placementMapping(pocket)
  const pocketCentre = mapping.directionAt([0, 0])
  const reach = pocket.kit.flatRadius / SEA_RADIUS + VIEW_HORIZON_RADIANS
  const ferrisWheel = createFerrisWheel(mapping)
  const coaster = createRollerCoasterTrain(mapping)
  const group = new Group()
  group.name = 'rides'
  group.add(ferrisWheel.group, coaster.group)

  return {
    group,
    ferrisWheel,
    coaster,
    update(frame: RideFrame) {
      group.visible = !frame.characterPosition || pocketCentre.angleTo(frame.characterPosition.clone().normalize()) < reach
      ferrisWheel.update(frame.elapsedSeconds)
      coaster.update(Math.min(frame.deltaSeconds, MAXIMUM_STEP_SECONDS))
    },
  }
}
