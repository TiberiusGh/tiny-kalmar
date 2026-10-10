import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addLampPost, addTree, addTrees, frameAt } from '../../decor'
import { addLane, addSignpost, addSquare } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const LANE_HALF_WIDTH = 0.75

export const MANOR_LANES: UnitPoint[][] = [
  [[1.7, 7.5], [1.7, 3.4], [1.3, 1.2], [0, 0]],
  [[-7.5, 1.5], [-4.5, 1.2], [-1.8, 0.5], [0, 0]],
  [[-4.4, -6.2], [-3.6, -3.6], [-1.6, -1], [0, 0]],
  [[7.3, 2.1], [5.5, 1.5], [3, 0.8], [0, 0]],
]

export function addCourtyardPaving(parts: PocketParts) {
  addSquare(parts.details, frameAt([0.6, 0.8], 4.2, 2.6), 'cobble')
  MANOR_LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'cobble'))
}

export function addEntranceFurniture(parts: PocketParts) {
  for (const spot of [[3.2, 6.8], [-6.8, 2.8], [-5.8, -5.6], [6.4, 3.4]] as UnitPoint[]) addSignpost(parts.structure, spot)
  for (const spot of [[3.4, 2.8], [-3, -2.2], [-0.4, 2.8]] as UnitPoint[]) addLampPost(parts.structure, spot)
}

export function addStreetTrees(parts: PocketParts) {
  addTrees(parts, [[7.4, -3.8], [-3.2, -7.4], [-3.2, 7.6], [4.2, 8.2]], 8200)
  addTree(parts, [-0.9, 7.6], 8300, new Color('#7fbf6a'))
}
