import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addLampPost, addMeadowGrass, addPad, addTrees, frameAt, PLAZA_LIFT, SAND_LIFT } from '../../decor'
import { addBarrel, addLane, addPlanter, addSignpost } from '../../furniture'
import { addHouseRow } from '../../houseRows'
import type { PocketParts } from '../../pocketKit'
import { addCar, addFlag, addKiosk } from '../shared/streetProps'

const LANE_HALF_WIDTH = 0.8
const PARKING_ROW_NORTH = -9.5
const CAR_SPACING = 1.1

const COLORS = {
  asphalt: new Color('#8a8f98'),
  red: new Color('#d63c3c'),
  white: new Color('#f6f2e8'),
  mustard: new Color('#f2c744'),
  bus: new Color('#d63c3c'),
  glass: new Color('#9bd0ea'),
  carPalette: ['#4fa7d9', '#d9544c', '#f6f2e8', '#7cc576', '#3f4a52', '#f5c542', '#b58be0'],
}

const LANES: UnitPoint[][] = [
  [[-1.3, 10.1], [-1.3, 8.2], [-9, 8.2], [-10.2, 4.8], [-9.6, 1.8], [-8, 0], [-5.6, 0]],
  [[0.1, -10.2], [0.1, -8], [-9, -7.6], [-10.2, -4.8], [-9.6, -1.8], [-8, 0]],
  [[8.9, 4.9], [8.2, 7.9], [-1.3, 8.2]],
  [[8.9, 4.9], [9.3, 0], [9, -6.8], [0.1, -8]],
]

const FLAG_SPOTS: UnitPoint[] = [[-3.3, 9.6], [0.9, 9.6], [-10.6, 6.4], [-10.6, -6.4], [9.9, 5.8], [9.9, -7.6], [-8, 3.2], [-8, -3.2]]

function addLanes(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'cobble'))
}

function carColor(index: number) {
  return new Color(COLORS.carPalette[index % COLORS.carPalette.length])
}

function addParkingRow(parts: PocketParts, firstEast: number, carCount: number, north: number, seedOffset: number) {
  for (let car = 0; car < carCount; car++) addCar(parts, [firstEast + car * CAR_SPACING, north], 90, carColor(car + seedOffset))
}

function addParkingLot(parts: PocketParts) {
  addPad(parts.details, frameAt([0, -9.8], 7.6, 1.6), SAND_LIFT, COLORS.asphalt)
  addParkingRow(parts, -6.6, 5, PARKING_ROW_NORTH, 0)
  addParkingRow(parts, 1.4, 5, PARKING_ROW_NORTH, 3)
  addParkingRow(parts, -5.5, 3, -11, 1)
  addParkingRow(parts, 2.5, 3, -11, 5)
}

function addFanShop(parts: PocketParts) {
  addHouseRow(parts, { start: [2.2, 9.2], headingDegrees: 0, widths: [3.2], depth: 1.4, levels: [2], palette: 'falu' })
  prism(parts.structure, frameAt([3.8, 9.1], 1.5, 0.3), 1.1, 1.25, COLORS.red, COLORS.red)
  addPlanter(parts.structure, [2, 8.6])
  addPlanter(parts.structure, [5.6, 8.6])
}

function addSupporterBus(parts: PocketParts) {
  prism(parts.structure, frameAt([10.6, -3.4], 1.8, 0.55, 90), 0.15, 1.5, COLORS.bus, COLORS.bus)
  prism(parts.details, frameAt([10.04, -3.4], 0.01, 1.5, 90), 0.8, 1.2, COLORS.glass, COLORS.glass)
}

function addConcourse(parts: PocketParts) {
  addKiosk(parts, [-5.2, 9.8], 0, new Color('#f4e3b0'), COLORS.mustard)
  addBarrel(parts.structure, [-4.2, 9.9])
  addBench(parts.structure, [-7.2, 9.2], 0)
  addBench(parts.structure, [10.3, 0.4], 90)
  addBench(parts.structure, [-9.6, -6.4], 270)
  addBench(parts.structure, [-9.6, 6.4], 270)
  addSignpost(parts.structure, [-2.5, 9])
  addSignpost(parts.structure, [1.2, -9.2])
  addSignpost(parts.structure, [9.9, 4.2])
  for (const spot of [[-8.4, 8.9], [3.8, 7.5], [7.4, 6.6], [8.2, -6.9], [-4.6, -7.1], [4.6, -7.1]] as UnitPoint[]) addLampPost(parts.structure, spot)
}

export function addArenaSurroundings(parts: PocketParts) {
  addLanes(parts)
  addPad(parts.details, frameAt([-9.4, 0], 3.2, 6), PLAZA_LIFT, new Color('#e6d9b6'))
  addParkingLot(parts)
  addFanShop(parts)
  addSupporterBus(parts)
  addConcourse(parts)
  FLAG_SPOTS.forEach((spot, index) => addFlag(parts, spot, index % 2 === 0 ? COLORS.red : COLORS.white))
  addTrees(parts, [[7.2, 10.2], [11.2, 2.4]], 6100)
  addMeadowGrass(parts, frameAt([10.4, 8], 1.5, 1.5), 30, 6201)
}
