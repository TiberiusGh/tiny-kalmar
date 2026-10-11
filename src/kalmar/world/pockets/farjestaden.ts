import { Color } from 'three'
import type { UnitPoint } from '../../sphericalGeometry'
import { addBench, addDiscPad, addLampPost, addMeadowGrass, addTrees, frameAt, PLAZA_LIFT } from '../decor'
import { addFlagPole, addLane, addSignpost } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addFarjestadenDessiQuay } from './dessiQuays'
import { FARJESTADEN_LANE } from './dessiBerths'
import { addEntrance } from './farjestaden/entrance'
import { addFairground } from './farjestaden/fairground'
import { addFerrisWheel } from './farjestaden/ferrisWheel'
import { addWaterPark } from './farjestaden/waterPark'
import { addRollerCoaster } from './farjestaden/rollerCoaster'

const LANE_HALF_WIDTH = 0.7
const WHEEL_HUB: UnitPoint = [3.6, 2]
const PLAZA_COLOR = new Color('#e8dcc0')
const LANES: UnitPoint[][] = [
  [[-5.1, 0.2], [-2.3, 0.2], [0, 0.2]],
  [[0, 5.1], [0, 2.4], [0, 0.2], [0, -2.4], [0, -5.1]],
  [[0, 0.2], [2.4, 0.4]],
]
const OAKS: UnitPoint[] = [[4.5, 4.0], [1.6, -4.6], [-2.6, -4.7], [5.1, 0.4], [-3.0, 5.0]]

function build(parts: PocketParts) {
  for (const lane of LANES) addLane(parts.details, lane, LANE_HALF_WIDTH, 'gravel')
  addLane(parts.details, FARJESTADEN_LANE, 0.5, 'gravel')
  addFarjestadenDessiQuay(parts)
  addDiscPad(parts.details, [0, 0.2], 1.3, PLAZA_LIFT, PLAZA_COLOR)
  addFairground(parts)
  addEntrance(parts)
  addWaterPark(parts)
  addFerrisWheel(parts, WHEEL_HUB)
  addRollerCoaster(parts)
  addSignpost(parts.structure, [-3.4, 1.9], 90)
  addFlagPole(parts.structure, [-4.6, -1.6])
  addLampPost(parts.structure, [-1.0, 1.2])
  addBench(parts.structure, [1.4, 1.1], 0)
  addTrees(parts, OAKS, 7100)
  addMeadowGrass(parts, frameAt([0, 0], 4, 4), 60, 7201)
}

export const farjestaden: PocketKit = {
  build,
  flatRadius: 6,
  places: { 'Ölands djurpark': [-1.2, 0.2] },
  waterBodies: [],
  walkRoutes: [
    [[-5.1, 0.2], [-2.3, 0.2], [0, 0.2], [0, 0]],
    [[0, 5.1], [0, 2.4], [0, 0.2], [0, 0]],
    [[0, -5.1], [0, -2.4], [0, 0.2], [0, 0]],
    [[-5.1, 0.2], [-2.3, 0.2], [-1.2, 0.2]],
    [[0, 0.2], [2.4, 0.4]],
    FARJESTADEN_LANE,
  ],
}
