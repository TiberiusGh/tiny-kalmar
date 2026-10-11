import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addLampPost, addMeadowGrass, addPad, addTrees, frameAt, SAND_LIFT } from '../../decor'
import { addLane } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { addCar } from '../../vehicles'
import { addFlag } from '../shared/streetProps'

const LANE_HALF_WIDTH = 0.8
const RING_HALF_EAST = 8
const RING_HALF_NORTH = 6.4
const CAR_SPACING = 1.1
const PITCH_EDGE_EAST = 3.3

const COLORS = {
  asphalt: new Color('#8a8f98'),
  red: new Color('#d0212b'),
  white: new Color('#f6f6fa'),
  carPalette: ['#4fa7d9', '#d9544c', '#f6f2e8', '#7cc576', '#3f4a52', '#f5c542', '#b58be0'],
}

function ringPoint(degrees: number): UnitPoint {
  const radians = (degrees * Math.PI) / 180
  return [Math.cos(radians) * RING_HALF_EAST, Math.sin(radians) * RING_HALF_NORTH]
}

function ringArc(fromDegrees: number, toDegrees: number): UnitPoint[] {
  const step = fromDegrees <= toDegrees ? 30 : -30
  const points: UnitPoint[] = []
  for (let degrees = fromDegrees; step > 0 ? degrees <= toDegrees : degrees >= toDegrees; degrees += step) points.push(ringPoint(degrees))
  return points
}

const GATE_LANE: UnitPoint[] = [ringPoint(0), [PITCH_EDGE_EAST, 0]]
const SLOTTET_CONNECTOR: UnitPoint[] = [[-2.9, 8.9], [-3.2, 6.9], ringPoint(120)]
const MALMEN_CONNECTOR: UnitPoint[] = [[8.9, 2.8], [8, 1.6], ringPoint(0)]
const STENSO_CONNECTOR: UnitPoint[] = [[-8.1, -4.7], [-7.3, -3.6], ringPoint(210)]
const SJOFARTSMUSEUM_CONNECTOR: UnitPoint[] = [[6.9, -6.3], [6, -5], ringPoint(-30)]
const HOSPITAL_CONNECTOR: UnitPoint[] = [[3, -8.9], [3.2, -7.4], ringPoint(-60)]
const PITCH_APPROACH: UnitPoint[] = [[PITCH_EDGE_EAST, 0], [2.9, 1], [0, 1], [0, 0]]

const ROAD_LANES: UnitPoint[][] = [
  [...ringArc(0, 360), ringPoint(0)],
  GATE_LANE,
  SLOTTET_CONNECTOR,
  MALMEN_CONNECTOR,
  STENSO_CONNECTOR,
  SJOFARTSMUSEUM_CONNECTOR,
  HOSPITAL_CONNECTOR,
]

export const ARENA_WALK_ROUTES: UnitPoint[][] = [
  [...MALMEN_CONNECTOR, ...PITCH_APPROACH],
  [...SJOFARTSMUSEUM_CONNECTOR, ...ringArc(-30, 0).slice(1), ...PITCH_APPROACH],
  [...SLOTTET_CONNECTOR, ...ringArc(120, 0).slice(1), ...PITCH_APPROACH],
  [...STENSO_CONNECTOR, ...ringArc(210, 360).slice(1), ...PITCH_APPROACH],
  [...HOSPITAL_CONNECTOR, ...ringArc(300, 360).slice(1), ...PITCH_APPROACH],
]

const FLAG_SPOTS: UnitPoint[] = [[6.2, 2.3], [6.2, -2.3]]
const LAMP_SPOTS: UnitPoint[] = [[-5.5, 7.4], [4.5, 7.2], [-6.8, 0], [8.9, -2], [-3, -7.4], [2.1, -7.2]]

function carColor(index: number) {
  return new Color(COLORS.carPalette[index % COLORS.carPalette.length])
}

function carStyle(carIndex: number) {
  return carIndex % 5 === 0 ? 'estate' : 'hatchback'
}

function addParkingRow(parts: PocketParts, firstEast: number, carCount: number, north: number, colorOffset: number) {
  for (let car = 0; car < carCount; car++) {
    const point: UnitPoint = [firstEast + car * CAR_SPACING, north]
    addCar(parts.structure, point, 90, carColor(car + colorOffset), carStyle(car))
  }
}

function addParkingLots(parts: PocketParts) {
  addPad(parts.details, frameAt([-1.4, -8.7], 3.1, 1.1), SAND_LIFT, COLORS.asphalt)
  addParkingRow(parts, -3.3, 5, -8.7, 0)
  addPad(parts.details, frameAt([3.8, 8.5], 2.2, 0.9), SAND_LIFT, COLORS.asphalt)
  addParkingRow(parts, 2.2, 3, 8.5, 3)
}

export function addArenaSurroundings(parts: PocketParts) {
  ROAD_LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'cobble'))
  addParkingLots(parts)
  FLAG_SPOTS.forEach((spot, index) => addFlag(parts, spot, index % 2 === 0 ? COLORS.red : COLORS.white))
  LAMP_SPOTS.forEach((spot) => addLampPost(parts.structure, spot))
  addTrees(parts, [[-9.4, 5.4], [8.6, 6.2], [-5.2, -9.4], [9.8, -1.6]], 6100)
  addMeadowGrass(parts, frameAt([-8.4, 6], 1.5, 1.5), 40, 6201)
}
