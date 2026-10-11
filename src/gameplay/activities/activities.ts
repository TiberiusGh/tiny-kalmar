import type { PerspectiveCamera, Scene, Vector3 } from 'three'
import type { Avatar } from '../../character/avatar'
import type { CharacterState } from '../../character/controller'
import type { MovementInput } from '../../input/keyboard'
import type { BenchSeat } from '../../kalmar/world/benchSeats'
import type { Planet } from '../../planet/planet'
import type { ActivityName } from '../../network/protocol'
import { createBenchSitting } from './benchSitting'
import { cathedralBellInteraction } from './cathedralBell'
import { createFerryRide } from './ferryRide'
import { createLighthouseLookout } from './lighthouseLookout'

export function createActivities(options: {
  scene: Scene
  planet: Planet
  avatar: Avatar
  seats: BenchSeat[]
  teleport: (target: Vector3) => void
  announce: (activity: ActivityName) => void
}) {
  const sitting = createBenchSitting(options)
  const ferry = createFerryRide(options)
  const bell = cathedralBellInteraction({ planet: options.planet, announceRinging: () => options.announce('bell') })
  const lookout = createLighthouseLookout({ planet: options.planet, avatar: options.avatar })
  const interactionPoints = [...sitting.interactionPoints, ...ferry.interactionPoints, bell, lookout.interactionPoint]

  function update(frame: { deltaSeconds: number; character: CharacterState; movement: MovementInput }) {
    sitting.update(frame)
    ferry.update(frame)
    lookout.update(frame)
  }

  function applyCamera(camera: PerspectiveCamera) {
    lookout.applyCamera(camera)
  }

  return {
    interactionPoints,
    update,
    applyCamera,
    isPlayerBusy: () => sitting.isSeated() || ferry.isRiding() || lookout.isActive(),
  }
}
