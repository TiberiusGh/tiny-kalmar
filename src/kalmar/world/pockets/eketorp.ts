import type { UnitPoint } from '../../sphericalGeometry'
import { addMeadowGrass, addTrees, frameAt } from '../decor'
import { addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addHarbour } from './eketorp/harbour'
import { addLangeJan, LANGE_JAN_BASE } from './eketorp/langeJan'
import { addOttenby } from './eketorp/ottenby'
import { addRingFort } from './eketorp/ringFort'

const LANE_HALF_WIDTH = 0.6
const LANES: UnitPoint[][] = [
  [
    [0, 4.2],
    [0, 0],
  ],
  [
    [0, 3.9],
    [2.2, 3.2],
    [3.5, 1.2],
    [3.6, -1.2],
    [2.9, -3],
    [2.2, -3.6],
  ],
  [
    [2.2, -3.6],
    [1.2, -3.6],
  ],
]
const TREES: UnitPoint[] = [
  [-3.6, 2.8],
  [-3.9, 1.2],
  [3.9, 3.2],
]

function build(parts: PocketParts) {
  for (const lane of LANES) addLane(parts.details, lane, LANE_HALF_WIDTH, 'gravel')
  addRingFort(parts)
  addLangeJan(parts)
  addOttenby(parts)
  addHarbour(parts)
  addTrees(parts, TREES, 8100)
  addMeadowGrass(parts, frameAt([0, 0], 4, 4), 80, 8201)
}

export const eketorp: PocketKit = {
  build,
  flatRadius: 5,
  places: {
    'Eketorps borg': [0, 1],
    'Långe Jan': [2.2, -3.6],
    'Långe Jan fyrtorn': LANGE_JAN_BASE,
    'Långe Jan dörr': [LANGE_JAN_BASE[0], LANGE_JAN_BASE[1] - 0.95],
  },
  waterBodies: [],
  walkRoutes: [
    [
      [0, 4.2],
      [0, 0],
    ],
    [
      [0, 4.2],
      [0, 3.9],
      [2.2, 3.2],
      [3.5, 1.2],
      [3.6, -1.2],
      [2.9, -3],
      [2.2, -3.6],
    ],
    [
      [0, 4.2],
      [0, 1],
    ],
  ],
}
