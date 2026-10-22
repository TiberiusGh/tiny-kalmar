import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addDiscPad, PLAZA_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { addSpiralSlides } from './spiralSlides'

const POOL_CENTRE: UnitPoint = [1.55, 2.0]
const POOL_RADIUS = 0.62
const SLIDE_TOWER: UnitPoint = [3.1, 2.45]

const COLORS = {
  coping: new Color('#f4f1e8'),
  poolEdge: new Color('#2f95b0'),
  pool: new Color('#3fb5d0'),
  poolLight: new Color('#7fd6e6'),
}

function addPool(parts: PocketParts) {
  addDiscPad(parts.details, POOL_CENTRE, POOL_RADIUS + 0.14, PLAZA_LIFT, COLORS.coping)
  addDiscPad(parts.details, POOL_CENTRE, POOL_RADIUS, PLAZA_LIFT + 0.004, COLORS.poolEdge)
  addDiscPad(parts.details, POOL_CENTRE, POOL_RADIUS - 0.08, PLAZA_LIFT + 0.007, COLORS.pool)
  addDiscPad(parts.details, [POOL_CENTRE[0] - 0.15, POOL_CENTRE[1] + 0.12], 0.22, PLAZA_LIFT + 0.01, COLORS.poolLight)
}

export function addWaterPark(parts: PocketParts) {
  addPool(parts)
  addSpiralSlides(parts, SLIDE_TOWER, POOL_CENTRE)
}
