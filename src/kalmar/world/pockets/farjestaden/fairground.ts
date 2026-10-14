import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addDiscPad, frameAt, PLAZA_LIFT } from '../../decor'
import { addFence } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { FLAMINGO_POND, TIGER_PEN, ZEBRA_PEN, type PenShape } from './enclosures'

const CAROUSEL_CENTRE: UnitPoint = [-1.7, -2.6]
const CAROUSEL_STRIPES = ['#d9544c', '#f5c542', '#4fa7d9']
const POND_COLOR = new Color('#6fb7d9')
const CAROUSEL_COLORS = { base: new Color('#f4f1e8'), pole: new Color('#f5c542') }

function addCarousel(parts: PocketParts) {
  lathe(parts.structure, CAROUSEL_CENTRE, [{ radius: 0.85, height: -0.05 }, { radius: 0.85, height: 0.15 }], 12, CAROUSEL_COLORS.base)
  lathe(parts.structure, CAROUSEL_CENTRE, [{ radius: 0.07, height: -0.05 }, { radius: 0.07, height: 1.3 }], 6, CAROUSEL_COLORS.pole)
  lathe(parts.structure, CAROUSEL_CENTRE, [{ radius: 0.95, height: 1.3 }, { radius: 0, height: 1.85 }], 12, new Color(CAROUSEL_STRIPES[0]))
  lathe(parts.structure, CAROUSEL_CENTRE, [{ radius: 0.97, height: 1.2 }, { radius: 0.97, height: 1.3 }], 12, new Color(CAROUSEL_STRIPES[1]))
  for (let horse = 0; horse < 4; horse++) {
    const angle = (horse / 4) * Math.PI * 2
    const point: UnitPoint = [CAROUSEL_CENTRE[0] + Math.cos(angle) * 0.6, CAROUSEL_CENTRE[1] + Math.sin(angle) * 0.6]
    prism(parts.structure, frameAt(point, 0.05, 0.05), -0.05, 1.3, CAROUSEL_COLORS.pole, CAROUSEL_COLORS.pole)
    prism(parts.structure, frameAt(point, 0.1, 0.06, (angle * 180) / Math.PI + 90), 0.5, 0.8, new Color(CAROUSEL_STRIPES[horse % 3]), new Color(CAROUSEL_STRIPES[horse % 3]))
  }
}

function penOutline({ centre, halfEast, halfNorth }: PenShape): UnitPoint[] {
  return [
    [centre[0] - halfEast, centre[1] - halfNorth], [centre[0] + halfEast, centre[1] - halfNorth],
    [centre[0] + halfEast, centre[1] + halfNorth], [centre[0] - halfEast, centre[1] + halfNorth], [centre[0] - halfEast, centre[1] - halfNorth],
  ]
}

function addPens(parts: PocketParts) {
  addFence(parts.structure, penOutline(TIGER_PEN), 'wood')
  addFence(parts.structure, penOutline(ZEBRA_PEN), 'wood')
}

function addFlamingoPond(parts: PocketParts) {
  addDiscPad(parts.details, FLAMINGO_POND.centre, FLAMINGO_POND.radius, PLAZA_LIFT, POND_COLOR)
}

export function addFairground(parts: PocketParts) {
  addCarousel(parts)
  addPens(parts)
  addFlamingoPond(parts)
}
