import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { DECK_HALF_WIDTH, deckHeightAt, RAIL_HEIGHT } from './profile'

const LAMP_ALONG_POSITIONS = [-5.4, -4.2, -3, -1.8, -0.6, 0.6, 1.8, 3, 4.2, 5.4]
const LAMP_POLE_HEIGHT = 1.7

const COLORS = {
  lampPole: new Color('#d9dcdc'),
  lampGlass: new Color('#ffe9a8'),
}

function addBridgeLamp(soup: TriangleSoup, side: number, along: number) {
  const base = deckHeightAt([0, along])
  const point: UnitPoint = [side * (DECK_HALF_WIDTH - 0.2), along]
  const top = base + RAIL_HEIGHT + LAMP_POLE_HEIGHT
  lathe(soup, point, [{ radius: 0.05, height: base }, { radius: 0.03, height: top }], 6, COLORS.lampPole)
  const glassProfile = [{ radius: 0.03, height: top }, { radius: 0.1, height: top + 0.06 }, { radius: 0.1, height: top + 0.16 }, { radius: 0, height: top + 0.24 }]
  lathe(soup, point, glassProfile, 6, COLORS.lampGlass)
}

export function addLamps(soup: TriangleSoup) {
  LAMP_ALONG_POSITIONS.forEach((along, index) => addBridgeLamp(soup, index % 2 === 0 ? -1 : 1, along))
}
