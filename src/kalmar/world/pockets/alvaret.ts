import type { UnitPoint } from '../../sphericalGeometry'
import { addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addStoraAlvaret } from './alvaret/alvar'
import { addStoneShip } from './alvaret/stoneShip'
import { addWindmillRow } from './alvaret/windmills'

const LANE_HALF_WIDTH = 0.6
const LANES: UnitPoint[][] = [
  [
    [0, 4.7],
    [0, 0],
    [0, -4.7],
  ],
  [
    [0, 0],
    [-1.8, 0],
  ],
  [
    [0, -0.5],
    [1.2, -0.5],
    [1.9, -0.5],
  ],
]

function build(parts: PocketParts) {
  for (const lane of LANES) addLane(parts.details, lane, LANE_HALF_WIDTH, 'gravel')
  addStoraAlvaret(parts)
  addWindmillRow(parts)
  addStoneShip(parts)
}

export const alvaret: PocketKit = {
  build,
  flatRadius: 5.5,
  places: { 'Ölands väderkvarnar': [-1.8, 0], Gettlinge: [1.9, -0.5] },
  waterBodies: [],
  walkRoutes: [
    [
      [0, 4.7],
      [0, 0],
    ],
    [
      [0, -4.7],
      [0, 0],
    ],
    [
      [0, 4.7],
      [0, 0],
      [-1.8, 0],
    ],
    [
      [0, -4.7],
      [0, -0.5],
      [1.9, -0.5],
    ],
  ],
}
