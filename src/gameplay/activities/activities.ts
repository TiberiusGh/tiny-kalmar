import type { PerspectiveCamera, Scene, Vector3 } from 'three'
import type { Avatar } from '../../character/avatar'
import type { CharacterState } from '../../character/controller'
import type { Obstacle } from '../../physics/orientedBoxObstacle'
import type { MovementInput } from '../../input/keyboard'
import type { BenchSeat } from '../../kalmar/world/benchSeats'
import type { Planet } from '../../planet/planet'
import type { ActivityName } from '../../network/protocol'
import type { RollerCoasterTrain } from '../../kalmar/world/rides/rollerCoasterRide'
import { createBenchSitting } from './benchSitting'
import { cathedralBellInteraction } from './cathedralBell'
import { createCoasterRide } from './coasterRide'
import { createDessiFerry } from './dessi/dessiFerry'
import { createFerryRide } from './ferryRide'
import { createLighthouseLookout } from './lighthouseLookout'

export function createActivities(options: {
  scene: Scene
  planet: Planet
  avatar: Avatar
  seats: BenchSeat[]
  coaster: RollerCoasterTrain
  teleport: (target: Vector3) => void
  standUpSpot: (seat: BenchSeat) => Vector3 | null
  addObstacle: (obstacle: Obstacle) => void
  announce: (activity: ActivityName) => void
}) {
  const sitting = createBenchSitting(options)
  const ferry = createFerryRide(options)
  const dessi = createDessiFerry(options)
  const bell = cathedralBellInteraction({ planet: options.planet, announceRinging: () => options.announce('bell') })
  const lookout = createLighthouseLookout({ planet: options.planet, avatar: options.avatar })
  const coasterRide = createCoasterRide(options)
  const interactionPoints = [
    ...sitting.interactionPoints,
    ...ferry.interactionPoints,
    ...dessi.interactionPoints,
    bell,
    lookout.interactionPoint,
    coasterRide.interactionPoint,
  ]

  function update(frame: { deltaSeconds: number; character: CharacterState; movement: MovementInput }) {
    sitting.update(frame)
    ferry.update(frame)
    dessi.update(frame)
    lookout.update(frame)
    coasterRide.update(frame)
  }

  function applyCamera(camera: PerspectiveCamera) {
    lookout.applyCamera(camera)
  }

  return {
    interactionPoints,
    update,
    applyCamera,
    startRemoteDessi: dessi.startRemoteCrossing,
    isPlayerBusy: () => sitting.isSeated() || ferry.isRiding() || dessi.isRiding() || lookout.isActive() || coasterRide.isRiding(),
  }
}
