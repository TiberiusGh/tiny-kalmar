import { Color } from 'three'
import type { UnitPoint } from '../../sphericalGeometry'
import { addDiscPad, addMeadowGrass, frameAt, PLAZA_LIFT } from '../decor'
import { addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'
import { asEntity } from '../sceneEntities'
import { addFarjestadenDessiQuay } from './dessiQuays'
import { FARJESTADEN_LANE } from './dessiBerths'
import { addEntrance } from './farjestaden/entrance'
import { addMonkeyLake } from './farjestaden/monkeyLake'
import { addMonkeyIsland } from './farjestaden/monkeyIsland'
import { addOakForest } from './farjestaden/oaks'
import { addInflatableClown } from './farjestaden/clown'
import { addStatues } from './farjestaden/statues'
import { addTigerEnclosure } from './farjestaden/tigerPen'
import { addZebraSavanna } from './farjestaden/savanna'
import { addFairground } from './farjestaden/fairground'
import { addFerrisWheel } from './farjestaden/ferrisWheel'
import { addWaterPark } from './farjestaden/waterPark'
import { addRollerCoaster } from './farjestaden/rollerCoaster'

const LANE_HALF_WIDTH = 0.7
export const WHEEL_HUB: UnitPoint = [4.9, 1.6]
const PLAZA_COLOR = new Color('#e8dcc0')
const LANES: UnitPoint[][] = [
  [
    [-5.1, 0.2],
    [-2.3, 0.2],
    [0, 0.2],
  ],
  [
    [0, 5.1],
    [0, 2.4],
    [0, 0.2],
    [0, -2.4],
    [0, -5.1],
  ],
  [
    [0, 0.2],
    [2.4, 0.4],
    [3.7, 0.55],
  ],
]
const COASTER_LANE: UnitPoint[] = [
  [0, 0.2],
  [0.6, -0.5],
  [1.2, -1.2],
]
const COASTER_LANE_HALF_WIDTH = 0.6

function build(parts: PocketParts) {
  for (const lane of LANES) addLane(parts.details, lane, LANE_HALF_WIDTH, 'gravel')
  addLane(parts.details, FARJESTADEN_LANE, 0.5, 'gravel')
  addLane(parts.details, COASTER_LANE, COASTER_LANE_HALF_WIDTH, 'gravel')
  asEntity('quay', () => addFarjestadenDessiQuay(parts))
  addDiscPad(parts.details, [0, 0.2], 1.3, PLAZA_LIFT, PLAZA_COLOR)
  addFairground(parts)
  addEntrance(parts)
  addInflatableClown(parts)
  addStatues(parts)
  addTigerEnclosure(parts)
  addZebraSavanna(parts)
  addMonkeyLake(parts)
  addMonkeyIsland(parts)
  addWaterPark(parts)
  addFerrisWheel(parts, WHEEL_HUB)
  addRollerCoaster(parts)
  addOakForest(parts)
  addMeadowGrass(parts, frameAt([0, 0], 4, 4), 60, 7201)
}

export const farjestaden: PocketKit = {
  build,
  flatRadius: 6,
  places: { 'Ölands djurpark': [0, 0.2] },
  waterBodies: [],
  walkRoutes: [
    [
      [-5.1, 0.2],
      [-2.3, 0.2],
      [0, 0.2],
      [0, 0],
    ],
    [
      [0, 5.1],
      [0, 2.4],
      [0, 0.2],
      [0, 0],
    ],
    [
      [0, -5.1],
      [0, -2.4],
      [0, 0.2],
      [0, 0],
    ],
    [
      [-5.1, 0.2],
      [-2.3, 0.2],
      [0, 0.2],
      [0.6, -0.5],
      [1.2, -1.2],
    ],
    [
      [0, 0.2],
      [2.4, 0.4],
      [3.7, 0.55],
    ],
    FARJESTADEN_LANE,
  ],
}
