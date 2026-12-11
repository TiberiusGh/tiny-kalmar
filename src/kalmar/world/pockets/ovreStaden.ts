import type { UnitPoint } from '../../sphericalGeometry'
import { addBlossomTree, addMeadowGrass, addTree, frameAt } from '../decor'
import { addBike, addFlagPole, addLane, addPlanter } from '../furniture'
import { addRealHouseRow, type RealHouseRow } from './realHouseRows'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addLarmtorget } from './ovreStaden/larmtorget'
import { addUnionMonument, terraceTopRoute } from './ovreStaden/monument'
import { addKalmarTheatre } from './ovreStaden/theatre'
import { addWaterTower } from './ovreStaden/waterTower'

const MONUMENT_CENTRE: UnitPoint = [-4.4, -4]
const MONUMENT_PLACE: UnitPoint = [MONUMENT_CENTRE[0] + 1.5, MONUMENT_CENTRE[1] + 2.3]
const WATER_TOWER_CENTRE: UnitPoint = [4.2, 3]
const WATER_TOWER_PLACE: UnitPoint = [5.2, 5.3]
const THEATRE_CENTRE: UnitPoint = [5.6, -5.2]

const places: Record<string, UnitPoint> = { Larmtorget: [0, 0], Unionsmonumentet: MONUMENT_PLACE, 'Gamla vattentornet': WATER_TOWER_PLACE }

const LANES: { points: UnitPoint[]; halfWidth: number }[] = [
  {
    points: [
      [0, 8.5],
      [0, 5.2],
      [0, 3.5],
      [0, 0],
    ],
    halfWidth: 0.8,
  },
  {
    points: [
      [0, 5.2],
      [2.6, 5.25],
      [5.2, 5.3],
    ],
    halfWidth: 0.7,
  },
  {
    points: [
      [8.4, -1.6],
      [5.6, -1],
      [2.8, 0.2],
      [0, 0],
    ],
    halfWidth: 0.8,
  },
  {
    points: [
      [-8.3, 1.8],
      [-5, 0.8],
      [-2.6, -0.2],
      [0, 0],
    ],
    halfWidth: 0.8,
  },
  {
    points: [
      [-1.1, -8.4],
      [-1.3, -4.5],
      [-0.6, -2],
      [0, 0],
    ],
    halfWidth: 0.8,
  },
  {
    points: [
      [-1.3, -4.5],
      [-3.2, -3.4],
      [-4.4, -2.6],
    ],
    halfWidth: 0.6,
  },
]

const HOUSE_ROWS: RealHouseRow[] = [
  { start: [-6, 4.6], headingDegrees: 0, widths: [1.6, 1.5, 1.5], depth: 2, levels: [3, 2, 3], palette: 'larmtorgetWhite' },
  { start: [-6.4, -3.4], headingDegrees: 90, widths: [1.6, 1.6], depth: 1.8, levels: [2, 3], palette: 'larmtorgetWhite' },
  { start: [3.6, -6.2], headingDegrees: 180, widths: [1.6, 1.6], depth: 1.5, levels: [2, 3], palette: 'larmtorgetWhite' },
  { start: [1.2, 6], headingDegrees: 0, widths: [1.5, 1.5], depth: 2, levels: [3, 2], palette: 'larmtorgetWhite' },
]

const TREES: UnitPoint[] = [
  [7.8, 0.6],
  [8.4, 2],
  [-8.2, 5.8],
  [-6.8, -6.4],
  [3.0, -8.4],
]
const BLOSSOM_TREES: UnitPoint[] = [
  [-3.4, -6.8],
  [-8.2, 4.2],
]
const BIKES: { point: UnitPoint; headingDegrees: number }[] = [
  { point: [-5.2, 3.9], headingDegrees: 0 },
  { point: [-2.4, 3.9], headingDegrees: 20 },
  { point: [-6.8, 3.2], headingDegrees: 90 },
]
const PLANTERS: UnitPoint[] = [
  [-4.0, 3.9],
  [-5.8, 2.4],
  [-2.2, -6.8],
  [3.6, 1.2],
]

function addLanes(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane.points, lane.halfWidth, 'cobble'))
}

function addStreetLife(parts: PocketParts) {
  BIKES.forEach((bike) => addBike(parts.structure, bike.point, bike.headingDegrees))
  PLANTERS.forEach((point) => addPlanter(parts.structure, point))
  addFlagPole(parts.structure, [8.0, -4.0])
}

function addGreenery(parts: PocketParts) {
  TREES.forEach((point, index) => addTree(parts, point, 4300 + index * 7))
  BLOSSOM_TREES.forEach((point, index) => addBlossomTree(parts, point, 4400 + index * 7))
  addMeadowGrass(parts, frameAt([0, 0], 9, 9), 120, 4501)
}

function build(parts: PocketParts) {
  addLanes(parts)
  addLarmtorget(parts)
  HOUSE_ROWS.forEach((row) => addRealHouseRow(parts, row))
  addKalmarTheatre(parts, THEATRE_CENTRE)
  addUnionMonument(parts, MONUMENT_CENTRE)
  addWaterTower(parts, WATER_TOWER_CENTRE)
  addStreetLife(parts)
  addGreenery(parts)
}

const walkRoutes: UnitPoint[][] = [
  [
    [0, 8.5],
    [0, 3.5],
    [0, 0],
  ],
  [
    [0, 8.5],
    [0, 5.2],
    [2.6, 5.25],
    [5.2, 5.3],
  ],
  [
    [8.4, -1.6],
    [5.6, -1],
    [2.8, 0.2],
    [0, 0],
  ],
  [
    [-8.3, 1.8],
    [-5, 0.8],
    [-2.6, -0.2],
    [0, 0],
  ],
  [
    [-1.1, -8.4],
    [-1.3, -4.5],
    [-0.6, -2],
    [0, 0],
  ],
  [
    [-1.1, -8.4],
    [-1.3, -4.5],
    [-3.2, -3.4],
    [-4.4, -2.6],
  ],
  [[-1.1, -8.4], [-1.3, -4.5], [-3.2, -3.4], [-4.4, -2.6], MONUMENT_PLACE],
  [MONUMENT_PLACE, ...terraceTopRoute(MONUMENT_CENTRE)],
]

export const ovreStaden: PocketKit = { build, flatRadius: 10, waterBodies: [], places, walkRoutes }
