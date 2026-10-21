import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addTree } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const OAK_COLORS = [new Color('#5e9a45'), new Color('#6aa64c'), new Color('#548f40')]
const OAK_POSITIONS: UnitPoint[] = [
  [-4.7, -4.0], [-2.2, -5.6], [-1.4, -5.8],
  [-5.4, 3.3], [-3.9, 4.85], [1.4, 5.7], [4.9, 3.7], [5.9, 1.9], [6.0, 0.3],
]

export function addOakForest(parts: PocketParts) {
  OAK_POSITIONS.forEach((position, index) => addTree(parts, position, 7100 + index * 11, OAK_COLORS[index % OAK_COLORS.length]))
}
