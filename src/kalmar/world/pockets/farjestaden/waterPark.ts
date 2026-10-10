import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addDiscPad, PLAZA_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const POOL_CENTRE: UnitPoint = [1.9, 3.0]
const SLIDE_TOWER: UnitPoint = [1.9, 4.4]
const POOL_COLOR = new Color('#3fb5d0')
const SLIDE_COLOR = new Color('#2d7dd2')
const TOWER_COLOR = new Color('#f4f1e8')

function addSlideTower(parts: PocketParts) {
  lathe(parts.structure, SLIDE_TOWER, [{ radius: 0.2, height: 0 }, { radius: 0.2, height: 1.8 }, { radius: 0, height: 1.85 }], 6, TOWER_COLOR)
  for (const ringHeight of [0.4, 0.9, 1.4]) {
    lathe(parts.structure, SLIDE_TOWER, [{ radius: 0.62, height: ringHeight }, { radius: 0.62, height: ringHeight + 0.12 }, { radius: 0.2, height: ringHeight + 0.12 }], 8, SLIDE_COLOR)
  }
}

export function addWaterPark(parts: PocketParts) {
  addDiscPad(parts.details, POOL_CENTRE, 0.85, PLAZA_LIFT, POOL_COLOR)
  addSlideTower(parts)
}
