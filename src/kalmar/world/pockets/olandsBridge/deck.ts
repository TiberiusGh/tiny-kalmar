import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import { frameAt } from '../../decor'
import { addSlantedBox } from '../../slantedBox'
import { BRIDGE_HALF_LENGTH, bridgeStations, DECK_HALF_WIDTH, deckHeightAt, girderBottomAt } from './profile'

const PARAPET_HEIGHT = 0.7
const PARAPET_HALF_WIDTH = 0.09
const PARAPET_HALF_LENGTH = BRIDGE_HALF_LENGTH - 0.4
const PARAPET_POST_SPACING = 1.2
const PIER_ALONG_POSITIONS = [-2.4, -1.3, -0.2, 0.9, 2, 2.9]
const PIER_BOTTOM_HEIGHT = -1.7
const MINIMUM_PIER_CLEARANCE = 0.3

const COLORS = {
  asphalt: new Color('#8f949c'),
  concrete: new Color('#bdb9a8'),
  concreteDark: new Color('#a29e8c'),
}

export function addDeck(soup: TriangleSoup) {
  const stations = bridgeStations()
  stations.slice(0, -1).forEach((from, index) => {
    addSlantedBox(soup, {
      start: [0, from],
      end: [0, stations[index + 1]],
      halfWidth: DECK_HALF_WIDTH,
      bottomHeightAt: girderBottomAt,
      topHeightAt: deckHeightAt,
      sideColor: COLORS.concrete,
      topColor: COLORS.asphalt,
      hasEndCaps: index === 0 || index === stations.length - 2,
    })
  })
}

function parapetStations() {
  return bridgeStations().filter((along) => Math.abs(along) <= PARAPET_HALF_LENGTH + 1e-6)
}

export function addParapets(soup: TriangleSoup) {
  const stations = parapetStations()
  for (const side of [-1, 1]) {
    const across = side * (DECK_HALF_WIDTH - PARAPET_HALF_WIDTH)
    stations.slice(0, -1).forEach((from, index) => {
      addSlantedBox(soup, {
        start: [across, from],
        end: [across, stations[index + 1]],
        halfWidth: PARAPET_HALF_WIDTH,
        bottomHeightAt: deckHeightAt,
        topHeightAt: (point) => deckHeightAt(point) + PARAPET_HEIGHT,
        sideColor: COLORS.concrete,
        topColor: COLORS.concreteDark,
        hasEndCaps: index === 0 || index === stations.length - 2,
      })
    })
    for (let along = -PARAPET_HALF_LENGTH; along <= PARAPET_HALF_LENGTH + 1e-6; along += PARAPET_POST_SPACING) {
      const height = deckHeightAt([0, along])
      prism(soup, frameAt([across, along], 0.1, 0.12), height, height + PARAPET_HEIGHT + 0.1, COLORS.concreteDark, COLORS.concreteDark)
    }
  }
}

export function addPiers(soup: TriangleSoup) {
  for (const along of PIER_ALONG_POSITIONS) {
    const girderBottom = girderBottomAt([0, along])
    if (girderBottom < MINIMUM_PIER_CLEARANCE) continue
    prism(soup, frameAt([0, along], 0.18, DECK_HALF_WIDTH * 0.62, 90), PIER_BOTTOM_HEIGHT, girderBottom, COLORS.concrete, COLORS.concrete)
    prism(soup, frameAt([0, along], 0.32, DECK_HALF_WIDTH * 0.9, 90), girderBottom - 0.3, girderBottom + 0.02, COLORS.concreteDark, COLORS.concreteDark)
  }
}
