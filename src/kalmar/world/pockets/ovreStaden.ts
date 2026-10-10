import type { UnitPoint } from '../../sphericalGeometry'
import { addBlossomTree, addMeadowGrass, addTree, frameAt } from '../decor'
import { addBike, addFlagPole, addLane, addPlanter, addSignpost } from '../furniture'
import { addHouseRow, type HouseRowDefinition } from '../houseRows'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addLarmtorget } from './ovreStaden/larmtorget'
import { addUnionMonument } from './ovreStaden/monument'
import { addKalmarTheatre } from './ovreStaden/theatre'
import { addWaterTower } from './ovreStaden/waterTower'

const MONUMENT_CENTRE: UnitPoint = [-5.6, -3.9]
const WATER_TOWER_CENTRE: UnitPoint = [3.8, 4.4]
const THEATRE_CENTRE: UnitPoint = [6.2, -2.8]

const places: Record<string, UnitPoint> = { Larmtorget: [0, 0], Unionsmonumentet: [-3.4, -2.8], 'Gamla vattentornet': [1.2, 3.3] }

const LANES: { points: UnitPoint[]; halfWidth: number }[] = [
  { points: [[0, 7.6], [0, 3.5], [0, 0]], halfWidth: 0.8 },
  { points: [[7.3, 2.4], [5, 0.9], [2.4, 0.3], [0, 0]], halfWidth: 0.8 },
  { points: [[2.3, -7.3], [1.4, -4], [0, 0]], halfWidth: 0.8 },
]

const HOUSE_ROWS: HouseRowDefinition[] = [
  { start: [-6, 4.6], headingDegrees: 0, widths: [1.7, 1.6, 1.7], depth: 2, levels: [3, 2, 3], palette: 'pastel' },
  { start: [-6.2, -2], headingDegrees: 90, widths: [1.8, 1.8, 1.8], depth: 1.8, levels: [2, 3, 2], palette: 'ochre' },
  { start: [-1.6, -5.6], headingDegrees: 180, widths: [1.7, 1.7], depth: 1.5, levels: [2, 3], palette: 'pastel' },
  { start: [6.2, -5.6], headingDegrees: 180, widths: [1.6, 1.6], depth: 1.5, levels: [3, 2], palette: 'ochre' },
]

const TREES: UnitPoint[] = [[7.8, 0], [7.6, 5.4], [-3.4, 6.6], [2.8, 7.4], [-6.8, -6.4], [4.6, -7], [-8.2, 5.8]]
const BLOSSOM_TREES: UnitPoint[] = [[-2.6, -3.4], [8.2, -5.4]]
const BIKES: { point: UnitPoint; headingDegrees: number }[] = [
  { point: [-5.2, 4.1], headingDegrees: 0 },
  { point: [-2.4, 4.1], headingDegrees: 20 },
  { point: [-5.7, 0.3], headingDegrees: 90 },
]
const PLANTERS: UnitPoint[] = [[-4.0, 4.1], [-5.8, -1.1], [-2.9, -4.9], [4.4, -0.6]]

function addLanes(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane.points, lane.halfWidth, 'cobble'))
}

function addStreetLife(parts: PocketParts) {
  BIKES.forEach((bike) => addBike(parts.structure, bike.point, bike.headingDegrees))
  PLANTERS.forEach((point) => addPlanter(parts.structure, point))
  addFlagPole(parts.structure, [3.4, -3.4])
  addSignpost(parts.structure, [1.5, 6.3], 90)
}

function addGreenery(parts: PocketParts) {
  TREES.forEach((point, index) => addTree(parts, point, 4300 + index * 7))
  BLOSSOM_TREES.forEach((point, index) => addBlossomTree(parts, point, 4400 + index * 7))
  addMeadowGrass(parts, frameAt([0, 0], 9, 9), 120, 4501)
}

function build(parts: PocketParts) {
  addLanes(parts)
  addLarmtorget(parts)
  HOUSE_ROWS.forEach((row) => addHouseRow(parts, row))
  addKalmarTheatre(parts, THEATRE_CENTRE)
  addUnionMonument(parts, MONUMENT_CENTRE)
  addWaterTower(parts, WATER_TOWER_CENTRE)
  addStreetLife(parts)
  addGreenery(parts)
}

export const ovreStaden: PocketKit = { build, flatRadius: 10, waterBodies: [], places }
