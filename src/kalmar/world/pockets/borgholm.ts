import type { UnitPoint } from '../../sphericalGeometry'
import { addTrees } from '../decor'
import { addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addRaukar } from './borgholm/raukar'
import { addBorgholmRuin } from './borgholm/ruin'
import { addSolliden } from './borgholm/solliden'

const LANE_HALF_WIDTH = 0.6
const LANES: UnitPoint[][] = [
  [
    [0, -4.9],
    [0, -1.2],
  ],
  [
    [0, -3.7],
    [-1.3, -3.5],
    [-2.4, -3.2],
  ],
]
const OAKS: UnitPoint[] = [
  [-4.3, -2.2],
  [-3.4, -4.1],
  [4.6, -0.2],
  [4.3, 1.4],
]

function build(parts: PocketParts) {
  for (const lane of LANES) addLane(parts.details, lane, LANE_HALF_WIDTH, 'gravel')
  addBorgholmRuin(parts)
  addSolliden(parts)
  addRaukar(parts)
  addTrees(parts, OAKS, 6100)
}

export const borgholm: PocketKit = {
  build,
  flatRadius: 5.5,
  places: { Borgholm: [-2.4, -3.2] },
  waterBodies: [],
  walkRoutes: [
    [
      [0, -4.7],
      [0, -2.5],
      [0, -1.2],
      [-0.45, 0.6],
      [0, 0],
    ],
    [
      [0, -4.7],
      [0, -3.7],
      [-2.4, -3.2],
    ],
  ],
}
