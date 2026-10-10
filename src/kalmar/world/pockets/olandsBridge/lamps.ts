import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { DECK_HALF_WIDTH, deckHeightAt } from './profile'

const LAMP_ALONG_POSITIONS = [-5.6, -4, -2.4, -0.8, 0.8, 2.4, 4, 5.6]
const LAMP_POLE_HEIGHT = 1.3
const PARAPET_HEIGHT = 0.7

const COLORS = {
  lampPole: new Color('#f4f1e8'),
  lampGlass: new Color('#ffe9a8'),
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
