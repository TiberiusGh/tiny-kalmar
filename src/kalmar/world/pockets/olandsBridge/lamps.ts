import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { DECK_HALF_WIDTH, deckHeightAt, ISLAND_DECK_START, RAIL_HEIGHT } from './profile'

const LAMP_ALONG_POSITIONS = [-5.4, -4.2, -3, -1.8, -0.6, 0.6, 1.8, 3, 4.2, 5.4]
const LAMP_DECK_MARGIN = 0.3
const LAMP_POLE_HEIGHT = 1.7

const COLORS = {
  lampPole: new Color('#d9dcdc'),
  lampGlass: new Color('#ffe9a8'),
}

function addBridgeLamp(soup: TriangleSoup, side: number, along: number) {
  const base = deckHeightAt([0, along])
  const point: UnitPoint = [side * (DECK_HALF_WIDTH - 0.2), along]
  const top = base + RAIL_HEIGHT + LAMP_POLE_HEIGHT
  const glassProfile = [
    { radius: 0.03, height: top },
    { radius: 0.1, height: top + 0.06 },
    { radius: 0.1, height: top + 0.16 },
    { radius: 0, height: top + 0.24 },
  ]
  lathe(
    soup,
    point,
    [
      { radius: 0.05, height: base },
      { radius: 0.03, height: top },
    ],
    6,
    COLORS.lampPole,
  )
  lathe(soup, point, glassProfile, 6, COLORS.lampGlass)
}

function standsOnDeck(along: number) {
  return along > ISLAND_DECK_START + LAMP_DECK_MARGIN
}

export function addLamps(soup: TriangleSoup) {
  LAMP_ALONG_POSITIONS.forEach((along, index) => {
    if (!standsOnDeck(along)) return
    addBridgeLamp(soup, index % 2 === 0 ? -1 : 1, along)
  })
}
