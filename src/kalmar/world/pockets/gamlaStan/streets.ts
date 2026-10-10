import { addPad, frameAt, PLAZA_LIFT } from '../../decor'
import { addLane, addSquare } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'

const LANE_HALF_WIDTH = 1
const CAFE_TERRACE_COLOR = new Color('#e2d8c3')

const LANES: UnitPoint[][] = [
  [[8.8, 3.2], [6.8, 3], [4.2, 2.8]],
  [[-4.7, 8.1], [-4.2, 6], [-3.6, 4], [-3.2, 2.5]],
  [[-9.2, -1.6], [-7, -1.3], [-4.2, -0.9]],
  [[5.4, -7.7], [5.3, -5.6], [4.4, -4], [3.4, -3.4]],
  [[-3.6, -3.6], [-5, -4.4], [-6, -5.3], [-6, -9.5]],
]

export function addStreets(parts: PocketParts) {
  addSquare(parts.details, frameAt([0, 0.5], 4.4, 5.4), 'cobble')
  addSquare(parts.details, frameAt([6.5, -3.4], 2.1, 2.4), 'flagstone')
  addPad(parts.details, frameAt([5.4, 4.6], 1.8, 0.5), PLAZA_LIFT, CAFE_TERRACE_COLOR)
  addPad(parts.details, frameAt([-4.9, 2.3], 0.6, 2.2), PLAZA_LIFT, CAFE_TERRACE_COLOR)
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'cobble'))
}
