import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import { addSlantedBox } from '../../slantedBox'
import { BRIDGE_HALF_LENGTH, bridgeStations, DECK_HALF_WIDTH, deckHeightAt, girderBottomAt, ISLAND_DECK_START, RAIL_HEIGHT } from './profile'

const RAIL_HALF_WIDTH = 0.035
const RAIL_INSET = 0.4
const RAIL_START = ISLAND_DECK_START + RAIL_INSET
const RAIL_END = BRIDGE_HALF_LENGTH - RAIL_INSET
const RAIL_POST_SPACING = 0.6
const RAIL_BAR_THICKNESS = 0.07
const PIER_SPACING = 0.8
const PIER_BOTTOM_HEIGHT = -1.7
const PIER_COLUMN_OFFSET = 0.62
const PIER_COLUMN_HALF_SIZE = 0.08
const MINIMUM_PIER_CLEARANCE = 0.3
const HEAVY_PIER_CLEARANCE = 0.9
const PIER_TAPER = 0.035
const BEAM_DEPTH = 0.12
const BEAM_HALF_THICKNESS = 0.09
const HAUNCH_LENGTH = 0.3
const HAUNCH_DROP = 0.16

const COLORS = {
  asphalt: new Color('#d2d3cf'),
  concrete: new Color('#c6c2b0'),
  concreteDark: new Color('#aaa591'),
  rail: new Color('#e4e6e6'),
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

function railStations() {
  return bridgeStations().filter((along) => along >= RAIL_START - 1e-6 && along <= RAIL_END + 1e-6)
}

function addRailBar(soup: TriangleSoup, across: number, barHeight: number) {
  const stations = railStations()
  stations.slice(0, -1).forEach((from, index) => {
    addSlantedBox(soup, {
      start: [across, from],
      end: [across, stations[index + 1]],
      halfWidth: RAIL_HALF_WIDTH,
      bottomHeightAt: (point) => deckHeightAt(point) + barHeight,
      topHeightAt: (point) => deckHeightAt(point) + barHeight + RAIL_BAR_THICKNESS,
      sideColor: COLORS.rail,
      topColor: COLORS.rail,
      hasEndCaps: index === 0 || index === stations.length - 2,
    })
  })
}

export function addParapets(soup: TriangleSoup) {
  for (const side of [-1, 1]) {
    const across = side * (DECK_HALF_WIDTH - RAIL_HALF_WIDTH * 2)
    addRailBar(soup, across, RAIL_HEIGHT - RAIL_BAR_THICKNESS)
    addRailBar(soup, across, RAIL_HEIGHT * 0.45)
    for (let along = RAIL_START; along <= RAIL_END + 1e-6; along += RAIL_POST_SPACING) {
      const height = deckHeightAt([0, along])
      prism(soup, frameAt([across, along], 0.03, 0.03), height, height + RAIL_HEIGHT, COLORS.rail, COLORS.rail)
    }
  }
}

function pierAlongPositions() {
  const count = Math.floor((BRIDGE_HALF_LENGTH * 2) / PIER_SPACING)
  return Array.from({ length: count }, (_, step) => -BRIDGE_HALF_LENGTH + PIER_SPACING * (step + 0.5))
}

function addTaperedColumn(soup: TriangleSoup, centre: UnitPoint, topHalfSize: number, girderBottom: number) {
  const profile = [
    { radius: (topHalfSize + PIER_TAPER) * Math.SQRT2, height: PIER_BOTTOM_HEIGHT },
    { radius: topHalfSize * Math.SQRT2, height: girderBottom },
  ]
  lathe(soup, centre, profile, 4, COLORS.concrete, Math.PI / 4)
}

function addHaunchedBeam(soup: TriangleSoup, along: number, girderBottom: number, beamReach: number) {
  const haunchStart = beamReach - HAUNCH_LENGTH
  const beamBottom = girderBottom - BEAM_DEPTH
  const sections: [number, number, number, number][] = [
    [-beamReach, -haunchStart, beamBottom - HAUNCH_DROP, beamBottom],
    [-haunchStart, haunchStart, beamBottom, beamBottom],
    [haunchStart, beamReach, beamBottom, beamBottom - HAUNCH_DROP],
  ]
  for (const [startAcross, endAcross, startBottom, endBottom] of sections) {
    addSlantedBox(soup, {
      start: [startAcross, along],
      end: [endAcross, along],
      halfWidth: BEAM_HALF_THICKNESS,
      bottomHeightAt: ([across]) => startBottom + ((endBottom - startBottom) * (across - startAcross)) / (endAcross - startAcross),
      topHeightAt: () => girderBottom + 0.02,
      sideColor: COLORS.concreteDark,
      topColor: COLORS.concreteDark,
      hasEndCaps: startAcross === -beamReach || endAcross === beamReach,
    })
  }
}

function addPierPair(soup: TriangleSoup, along: number, girderBottom: number) {
  const isHeavy = girderBottom > HEAVY_PIER_CLEARANCE
  const columnHalfSize = isHeavy ? PIER_COLUMN_HALF_SIZE * 1.6 : PIER_COLUMN_HALF_SIZE
  for (const side of [-1, 1]) addTaperedColumn(soup, [side * PIER_COLUMN_OFFSET, along], columnHalfSize, girderBottom)
  if (isHeavy) return addHaunchedBeam(soup, along, girderBottom, PIER_COLUMN_OFFSET + columnHalfSize + 0.04)
  const crossBeam = frameAt([0, along], 0.07, PIER_COLUMN_OFFSET + 0.12, 90)
  prism(soup, crossBeam, girderBottom - 0.14, girderBottom + 0.02, COLORS.concreteDark, COLORS.concreteDark)
}

export function addPiers(soup: TriangleSoup) {
  for (const along of pierAlongPositions()) {
    const girderBottom = girderBottomAt([0, along])
    if (girderBottom < MINIMUM_PIER_CLEARANCE) continue
    addPierPair(soup, along, girderBottom)
  }
}
