import { Color, Group, Matrix4, Vector3 } from 'three'
import { blob, box, mergedPart, partMesh } from '../creatures/creatureParts'
import { LIFT_END_DISTANCE } from '../pockets/farjestaden/appelmaskenTrack'
import { RAIL_TOP_LIFT, STATION_STOP_DISTANCE, stationPlatformPoint, trackFrameAt } from '../pockets/farjestaden/rollerCoaster'
import { withSurfaceMapping, type SurfaceMapping } from '../../surfaceMapping'
import { createTrainMotion } from './coasterTrack'

export const CAR_COUNT = 6
export const CAR_SPACING = 0.58
export const SEATS_PER_CAR = 2
const SEAT_SIDE_OFFSET = 0.1
const SEAT_FLOOR_LIFT = 0.05
const BOARDING_CAR = 1.5
const EXIT_DISTANCE_BEHIND_STOP = 2.2
const EXIT_LIFT = 0.1

export interface CoasterSeat {
  position: Vector3
  forward: Vector3
  up: Vector3
}

const COLORS = {
  body: new Color('#6cc04a'),
  bodyShade: new Color('#4f9a35'),
  belly: new Color('#f2d04a'),
  seat: new Color('#7a2f8f'),
  bar: new Color('#f4f1e8'),
  eye: new Color('#ffffff'),
  pupil: new Color('#1d1d1f'),
  mouth: new Color('#8a1f1d'),
  cheek: new Color('#f08aa0'),
  antennaTip: new Color('#d23a2c'),
}

function bodySegment() {
  return [
    blob(COLORS.body, [0.24, 0.12, 0.19], [0, 0.1, 0]),
    blob(COLORS.bodyShade, [0.08, 0.1, 0.17], [-0.24, 0.1, 0]),
    box(COLORS.belly, [0.2, 0.02, 0.17], [0, 0.015, 0]),
    box(COLORS.seat, [0.13, 0.025, 0.17], [-0.04, 0.17, 0]),
    box(COLORS.seat, [0.025, 0.09, 0.17], [-0.17, 0.25, 0]),
    box(COLORS.bar, [0.015, 0.015, 0.16], [0.1, 0.31, 0]),
  ]
}

function wormHead() {
  return [
    blob(COLORS.body, [0.2, 0.22, 0.2], [0.3, 0.3, 0]),
    ...[-1, 1].flatMap((side) => [
      blob(COLORS.eye, [0.06, 0.07, 0.06], [0.44, 0.39, side * 0.08]),
      blob(COLORS.pupil, [0.03, 0.035, 0.03], [0.49, 0.39, side * 0.08]),
      blob(COLORS.cheek, [0.03, 0.025, 0.04], [0.45, 0.27, side * 0.13]),
      box(COLORS.pupil, [0.012, 0.11, 0.012], [0.28, 0.58, side * 0.07], [side * 0.25, 0, 0]),
      blob(COLORS.antennaTip, [0.04, 0.04, 0.04], [0.28, 0.69, side * 0.1]),
    ]),
    box(COLORS.mouth, [0.015, 0.02, 0.09], [0.49, 0.23, 0]),
    box(COLORS.mouth, [0.015, 0.02, 0.025], [0.48, 0.25, 0.1], [0.5, 0, 0]),
    box(COLORS.mouth, [0.015, 0.02, 0.025], [0.48, 0.25, -0.1], [-0.5, 0, 0]),
  ]
}

function carGeometry(carIndex: number) {
  const isHead = carIndex === 0
  return mergedPart(isHead ? [...bodySegment(), ...wormHead()] : bodySegment())
}

function carPlacement(distance: number) {
  const frame = trackFrameAt(distance)
  const position = frame.centre.clone().addScaledVector(frame.up, RAIL_TOP_LIFT)
  const basis = new Matrix4().makeBasis(frame.forward, frame.up, frame.side)
  return { position, basis, frame }
}

export type RollerCoasterTrain = ReturnType<typeof createRollerCoasterTrain>

export function createRollerCoasterTrain(mapping: SurfaceMapping) {
  const group = new Group()
  group.name = 'roller-coaster-train'
  const cars = Array.from({ length: CAR_COUNT }, (_, index) => partMesh(`coaster-car-${index}`, carGeometry(index)))
  group.add(...cars)
  const motion = createTrainMotion()
  const seats: CoasterSeat[] = Array.from({ length: CAR_COUNT * SEATS_PER_CAR }, () => ({ position: new Vector3(), forward: new Vector3(), up: new Vector3() }))

  function placeCars() {
    withSurfaceMapping(mapping, placeCarsOnTrack)
  }

  function placeCarsOnTrack() {
    cars.forEach((car, carIndex) => {
      const { position, basis, frame } = carPlacement(motion.leadDistance() - carIndex * CAR_SPACING)
      car.position.copy(position)
      car.quaternion.setFromRotationMatrix(basis)
      for (let seatIndex = 0; seatIndex < SEATS_PER_CAR; seatIndex++) {
        const seat = seats[carIndex * SEATS_PER_CAR + seatIndex]
        const sideways = (seatIndex === 0 ? -1 : 1) * SEAT_SIDE_OFFSET
        seat.position.copy(position).addScaledVector(frame.up, SEAT_FLOOR_LIFT).addScaledVector(frame.side, sideways).addScaledVector(frame.forward, -0.04)
        seat.forward.copy(frame.forward)
        seat.up.copy(frame.up)
      }
    })
  }

  function stationPoints() {
    const boardingPosition = stationPlatformPoint(STATION_STOP_DISTANCE - BOARDING_CAR * CAR_SPACING)
    const exitPosition = stationPlatformPoint(STATION_STOP_DISTANCE - EXIT_DISTANCE_BEHIND_STOP)
    const exitFacing = stationPlatformPoint(STATION_STOP_DISTANCE - EXIT_DISTANCE_BEHIND_STOP, 1.5)
      .sub(exitPosition)
      .normalize()
    return { boardingPosition, exitPosition: exitPosition.addScaledVector(exitPosition.clone().normalize(), EXIT_LIFT), exitFacing }
  }

  let previousLeadDistance = motion.leadDistance()
  let crestCount = 0

  function countCrest() {
    const leadDistance = motion.leadDistance()
    if (previousLeadDistance < LIFT_END_DISTANCE && leadDistance >= LIFT_END_DISTANCE) crestCount += 1
    previousLeadDistance = leadDistance
  }

  placeCars()
  return {
    group,
    cars,
    seats,
    ...withSurfaceMapping(mapping, stationPoints),
    isDwelling: motion.isDwelling,
    lapsCompleted: motion.lapsCompleted,
    crestCount: () => crestCount,
    update(deltaSeconds: number) {
      motion.update(deltaSeconds)
      countCrest()
      placeCars()
    },
  }
}
