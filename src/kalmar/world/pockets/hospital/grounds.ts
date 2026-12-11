import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addFlowerBed, addHedge, addLampPost, addPad, addTree, frameAt, PLAZA_LIFT } from '../../decor'
import { addBin, addLane, addSquare } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { addAmbulance, addCar } from '../../vehicles'

export const ENTRANCE_FROM_ARENA: UnitPoint = [-5.19, 5.03]
export const ENTRANCE_FROM_SJOFARTSMUSEUM: UnitPoint = [2.46, 6.79]
export const MAIN_SQUARE: UnitPoint = [-2.9, -1.4]
export const PSYCHIATRY_SPOT: UnitPoint = [3.3, 0.4]

const ARENA_LANE: UnitPoint[] = [ENTRANCE_FROM_ARENA, [-4.2, 4], [-2.9, 2.6], [-2.9, -0.2], MAIN_SQUARE]
const SJOFARTSMUSEUM_LANE: UnitPoint[] = [ENTRANCE_FROM_SJOFARTSMUSEUM, [2.9, 5], [3.3, 3], PSYCHIATRY_SPOT]
const CROSS_LANE: UnitPoint[] = [
  [-2.9, 0],
  [3.3, 0],
]
const AMBULANCE_BAY_LANE: UnitPoint[] = [
  [3.3, 2.6],
  [5.8, 2.6],
]
const CAR_COLORS = [new Color('#c9ccd1'), new Color('#2f4b6e'), new Color('#b8bcc2')]
const TREE_POINTS: UnitPoint[] = [
  [-1, 4.6],
  [0.9, 3.3],
  [-0.2, 6.2],
  [-7, 3.4],
  [5.1, 4.7],
  [-2, 6.8],
  [7.4, -2.6],
]
const PARKING_PAD_COLOR = new Color('#8b9097')
const PARKING_CAR_ROWS = [-0.6, 0.5, 1.6]

function addLanes(parts: PocketParts) {
  addLane(parts.details, ARENA_LANE, 0.9, 'asphalt')
  addLane(parts.details, SJOFARTSMUSEUM_LANE, 0.9, 'asphalt')
  addLane(parts.details, CROSS_LANE, 0.9, 'asphalt')
  addLane(parts.details, AMBULANCE_BAY_LANE, 0.8, 'asphalt')
  addSquare(parts.details, frameAt(MAIN_SQUARE, 1.6, 0.9), 'flagstone')
  addSquare(parts.details, frameAt(PSYCHIATRY_SPOT, 1.6, 0.9), 'flagstone')
}

function addParking(parts: PocketParts) {
  addPad(parts.details, frameAt([-6.2, 0.5], 1.1, 1.9), PLAZA_LIFT, PARKING_PAD_COLOR)
  PARKING_CAR_ROWS.forEach((northOffset, index) => addCar(parts.painted, [-6.2, northOffset], 0, CAR_COLORS[index], index % 3 === 0 ? 'estate' : 'hatchback'))
}

function addAmbulanceBay(parts: PocketParts) {
  addPad(parts.details, frameAt([6, 3.1], 1.3, 1.6), PLAZA_LIFT, PARKING_PAD_COLOR)
  addAmbulance(parts.painted, [5.45, 3.1], 90)
  addAmbulance(parts.painted, [6.55, 3.1], 90)
}

function addGreenery(parts: PocketParts) {
  TREE_POINTS.forEach((point, index) => addTree(parts, point, index + 11))
  addFlowerBed(parts, frameAt([0.5, 4.8], 0.7, 0.35), 3)
  addHedge(parts.structure, frameAt([-0.9, 2.4], 0.9, 0.12))
}

function addStreetFurniture(parts: PocketParts) {
  addBench(parts.structure, [-1.5, 1.2], 90)
  addBench(parts.structure, [-3.9, -0.6], 0)
  addBin(parts.structure, [-4.1, -1.3])
  for (const point of [
    [-1.8, 3],
    [2.0, 3],
    [-1.8, -0.9],
    [4.6, 1.2],
  ] as UnitPoint[])
    addLampPost(parts.structure, point)
}

export function addGrounds(parts: PocketParts) {
  addLanes(parts)
  addParking(parts)
  addAmbulanceBay(parts)
  addGreenery(parts)
  addStreetFurniture(parts)
}
