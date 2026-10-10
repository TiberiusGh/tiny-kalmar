import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addDiscPad, frameAt, PLAZA_LIFT } from '../../decor'
import { addFence } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { addFlamingo, addTiger, addZebra } from './animals'

const GATE_CENTRE: UnitPoint = [-2.3, 0.2]
const GATE_HALF_SPAN = 1.0
const GATE_BEAM_BOTTOM = 1.8
const CAROUSEL_CENTRE: UnitPoint = [-1.7, -2.6]
const FLAMINGO_POND_CENTRE: UnitPoint = [-1.6, 3.6]
const FLAMINGO_POINTS: UnitPoint[] = [[-1.9, 3.5], [-1.4, 3.9], [-1.4, 3.2]]
const TIGER_PEN_CENTRE: UnitPoint = [-3.6, 3.2]
const ZEBRA_PEN_CENTRE: UnitPoint = [-3.8, -2.8]
const CAROUSEL_STRIPES = ['#d9544c', '#f5c542', '#4fa7d9']
const POND_COLOR = new Color('#6fb7d9')
const GATE_COLORS = { pillar: new Color('#f5c542'), beam: new Color('#d9544c'), sign: new Color('#4fa7d9') }
const CAROUSEL_COLORS = { base: new Color('#f4f1e8'), pole: new Color('#f5c542') }

function addGate(parts: PocketParts) {
  for (const side of [-1, 1]) {
    prism(parts.structure, frameAt([GATE_CENTRE[0], GATE_CENTRE[1] + side * GATE_HALF_SPAN], 0.14, 0.14), 0, GATE_BEAM_BOTTOM, GATE_COLORS.pillar, GATE_COLORS.pillar)
  }
  prism(parts.structure, frameAt(GATE_CENTRE, 0.12, GATE_HALF_SPAN + 0.2), GATE_BEAM_BOTTOM, GATE_BEAM_BOTTOM + 0.25, GATE_COLORS.beam, GATE_COLORS.beam)
  prism(parts.structure, frameAt(GATE_CENTRE, 0.1, 0.5), GATE_BEAM_BOTTOM + 0.25, GATE_BEAM_BOTTOM + 0.55, GATE_COLORS.sign, GATE_COLORS.sign)
}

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

function penOutline(centre: UnitPoint, halfEast: number, halfNorth: number): UnitPoint[] {
  return [
    [centre[0] - halfEast, centre[1] - halfNorth], [centre[0] + halfEast, centre[1] - halfNorth],
    [centre[0] + halfEast, centre[1] + halfNorth], [centre[0] - halfEast, centre[1] + halfNorth], [centre[0] - halfEast, centre[1] - halfNorth],
  ]
}

function addPens(parts: PocketParts) {
  addFence(parts.structure, penOutline(TIGER_PEN_CENTRE, 1, 0.8), 'wood')
  addTiger(parts, [TIGER_PEN_CENTRE[0] - 0.1, TIGER_PEN_CENTRE[1]], 20)
  addFence(parts.structure, penOutline(ZEBRA_PEN_CENTRE, 0.9, 0.8), 'wood')
  addZebra(parts, [ZEBRA_PEN_CENTRE[0] - 0.1, ZEBRA_PEN_CENTRE[1] + 0.2], 0)
}

function addFlamingoPond(parts: PocketParts) {
  addDiscPad(parts.details, FLAMINGO_POND_CENTRE, 0.8, PLAZA_LIFT, POND_COLOR)
  for (const point of FLAMINGO_POINTS) addFlamingo(parts, point)
}

export function addFairground(parts: PocketParts) {
  addGate(parts)
  addCarousel(parts)
  addPens(parts)
  addFlamingoPond(parts)
}
