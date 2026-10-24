import type { Vector3 } from 'three'
import type { Avatar } from '../../character/avatar'
import { orientationFrom, type CharacterState } from '../../character/controller'
import type { MovementInput } from '../../input/keyboard'
import type { BenchSeat } from '../../kalmar/world/benchSeats'
import { BENCH_SEAT_HEIGHT } from '../../kalmar/world/decor'
import type { InteractionPoint } from '../interactions'

const SEAT_RADIUS = 1.1
const BENCH_TOP_LIFT = 0.6

function isMoving(movement: MovementInput) {
  return movement.forward !== 0 || movement.right !== 0 || movement.jumpRequested
}

export function createBenchSitting(options: {
  seats: BenchSeat[]
  avatar: Avatar
  teleport: (target: Vector3) => void
  standUpSpot: (seat: BenchSeat) => Vector3 | null
  announce: (activity: 'sit' | 'stand') => void
}) {
  let seat: BenchSeat | undefined

  function sitOn(chosenSeat: BenchSeat) {
    seat = chosenSeat
    options.avatar.setSeated(true)
    options.announce('sit')
  }

  function standUp() {
    if (!seat) return
    const onTheBench = seat.position.clone().addScaledVector(seat.position.clone().normalize(), BENCH_TOP_LIFT)
    options.teleport(options.standUpSpot(seat) ?? onTheBench)
    options.avatar.setSeated(false)
    options.announce('stand')
    seat = undefined
  }

  function holdOnSeat(character: CharacterState, currentSeat: BenchSeat) {
    const up = currentSeat.position.clone().normalize()
    const seatedPosition = currentSeat.position.clone().addScaledVector(up, currentSeat.seatHeight - BENCH_SEAT_HEIGHT)
    options.teleport(seatedPosition)
    character.position.copy(seatedPosition)
    character.up.copy(up)
    character.quaternion.copy(orientationFrom(currentSeat.facing, up))
    character.horizontalSpeed = 0
    character.inAir = false
  }

  function update(frame: { character: CharacterState; movement: MovementInput }) {
    if (!seat) return
    if (isMoving(frame.movement)) return standUp()
    holdOnSeat(frame.character, seat)
  }

  const interactionPoints: InteractionPoint[] = options.seats.map((benchSeat) => ({
    position: benchSeat.position,
    radius: SEAT_RADIUS,
    label: { sv: 'Sitt', en: 'Sit' },
    onActivate: () => sitOn(benchSeat),
  }))

  return { interactionPoints, update, isSeated: () => seat !== undefined }
}
