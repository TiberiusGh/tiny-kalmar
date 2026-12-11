import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addTree } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const OAK_COLORS = [new Color('#5e9a45'), new Color('#6aa64c'), new Color('#548f40')]
const OAK_POSITIONS: UnitPoint[] = [
  [-5.0, 3.3],
  [-2.6, 5.6],
  [-1.6, 5.75],
  [3.9, 4.6],
  [-5.3, -2.7],
  [-2.0, -5.75],
]

export function addOakForest(parts: PocketParts) {
  OAK_POSITIONS.forEach((position, index) => addTree(parts, position, 7100 + index * 11, OAK_COLORS[index % OAK_COLORS.length]))
}
