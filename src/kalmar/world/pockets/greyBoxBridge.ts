import { Color } from 'three'
import type { UnitPoint } from '../../sphericalGeometry'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addSlantedBox } from '../slantedBox'

const HALF_LENGTH = 6.2
const HALF_WIDTH = 1.2
const TOP_HEIGHT = 1.6
const DECK_COLOR = new Color('#9a9fa8')
const SIDE_COLOR = new Color('#e4dfd0')

function deckHeightAt(point: UnitPoint) {
  const progress = 1 - Math.abs(point[1]) / HALF_LENGTH
  return 0.05 + TOP_HEIGHT * Math.sin((Math.PI / 2) * Math.min(1, progress * 1.6))
}

const STATION_COUNT = 14

function stationAt(index: number): UnitPoint {
  return [0, -HALF_LENGTH + (index / STATION_COUNT) * HALF_LENGTH * 2]
}

function build(parts: PocketParts) {
  for (let index = 0; index < STATION_COUNT; index++) addDeckSegment(parts, stationAt(index), stationAt(index + 1))
}

function addDeckSegment(parts: PocketParts, start: UnitPoint, end: UnitPoint) {
  addSlantedBox(parts.structure, {
    start,
    end,
    halfWidth: HALF_WIDTH,
    bottomHeightAt: (point) => deckHeightAt(point) - 0.4,
    topHeightAt: deckHeightAt,
    sideColor: SIDE_COLOR,
    topColor: DECK_COLOR,
    hasEndCaps: false,
  })
}

export const greyBoxBridge: PocketKit = { build, flatRadius: 2, waterBodies: [], places: {} }
