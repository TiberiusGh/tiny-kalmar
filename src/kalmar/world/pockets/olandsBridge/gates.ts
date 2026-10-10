import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import { BRIDGE_HALF_LENGTH, DECK_HALF_WIDTH, deckHeightAt } from './profile'

const END_GATE_ALONG = BRIDGE_HALF_LENGTH - 0.5
const END_GATE_HEIGHT = 2
const SUMMIT_GATE_ALONG = 0.6
const SUMMIT_GATE_HEIGHT = 2.3
const LAMP_ALONG_POSITIONS = [-4.8, -3.2, -1.6, 1.6, 3.2, 4.8]
const LAMP_POLE_HEIGHT = 1.3
const PARAPET_HEIGHT = 0.7

const COLORS = {
  pillar: new Color('#f4f1e8'),
  lintel: new Color('#f4f1e8'),
  stripe: new Color('#c8453d'),
  lampPole: new Color('#3f4a52'),
  lampGlass: new Color('#ffe9a8'),
}

function addPortal(soup: TriangleSoup, along: number, clearance: number) {
  const baseHeight = deckHeightAt([0, along])
  const topHeight = baseHeight + clearance
  for (const side of [-1, 1]) {
    prism(soup, frameAt([side * (DECK_HALF_WIDTH - 0.05), along], 0.14, 0.14), baseHeight, topHeight, COLORS.pillar, COLORS.pillar)
  }
  prism(soup, frameAt([0, along], DECK_HALF_WIDTH + 0.05, 0.16), topHeight, topHeight + 0.22, COLORS.lintel, COLORS.lintel)
  prism(soup, frameAt([0, along], DECK_HALF_WIDTH + 0.08, 0.19), topHeight + 0.22, topHeight + 0.3, COLORS.stripe, COLORS.stripe)
}

export function addGates(soup: TriangleSoup) {
  for (const side of [-1, 1]) {
    addPortal(soup, side * END_GATE_ALONG, END_GATE_HEIGHT)
    addPortal(soup, side * SUMMIT_GATE_ALONG, SUMMIT_GATE_HEIGHT)
  }
}

function addBridgeLamp(soup: TriangleSoup, side: number, along: number) {
  const base = deckHeightAt([0, along]) + PARAPET_HEIGHT
  const point: UnitPoint = [side * (DECK_HALF_WIDTH - 0.09), along]
  const top = base + LAMP_POLE_HEIGHT
  lathe(soup, point, [{ radius: 0.06, height: base }, { radius: 0.045, height: top }], 6, COLORS.lampPole)
  const glassProfile = [{ radius: 0.05, height: top }, { radius: 0.16, height: top + 0.1 }, { radius: 0.16, height: top + 0.28 }, { radius: 0, height: top + 0.4 }]
  lathe(soup, point, glassProfile, 6, COLORS.lampGlass)
}

export function addLamps(soup: TriangleSoup) {
  LAMP_ALONG_POSITIONS.forEach((along, index) => addBridgeLamp(soup, index % 2 === 0 ? -1 : 1, along))
}
