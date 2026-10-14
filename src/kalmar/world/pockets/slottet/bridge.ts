import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addLampPost } from '../../decor'
import { addSlantedBox } from '../../slantedBox'

const DECK_COLOR = new Color('#d6cbb0')
const DECK_SIDE_COLOR = new Color('#a99b80')
const RAIL_COLOR = new Color('#b8ac90')
const DECK_BOTTOM = -1.6
const DECK_TOP = 0.5
const DECK_HALF_WIDTH = 1
const RAIL_HALF_WIDTH = 0.07
const RAIL_HEIGHT = 0.45
const GROUND_LIFT = 0.01
const LAMP_OFFSET = 1.35

interface DeckSegment {
  startEast: number
  endEast: number
  startHeight: number
  endHeight: number
}

const SEGMENTS: DeckSegment[] = [
  { startEast: -3.5, endEast: -5.1, startHeight: GROUND_LIFT, endHeight: DECK_TOP },
  { startEast: -5.1, endEast: -9.3, startHeight: DECK_TOP, endHeight: DECK_TOP },
  { startEast: -9.3, endEast: -10.9, startHeight: DECK_TOP, endHeight: GROUND_LIFT },
]

function heightAlong(segment: DeckSegment) {
  return (point: UnitPoint) => {
    const fraction = (point[0] - segment.startEast) / (segment.endEast - segment.startEast)
    return segment.startHeight + (segment.endHeight - segment.startHeight) * fraction
  }
}

function addDeckSegment(structure: TriangleSoup, segment: DeckSegment, north: number, hasRails: boolean) {
  const topHeightAt = heightAlong(segment)
  const start: UnitPoint = [segment.startEast, north]
  const end: UnitPoint = [segment.endEast, north]
  addSlantedBox(structure, { start, end, halfWidth: DECK_HALF_WIDTH, bottomHeightAt: () => DECK_BOTTOM, topHeightAt, sideColor: DECK_SIDE_COLOR, topColor: DECK_COLOR })
  if (!hasRails) return
  for (const side of [-1, 1]) {
    const railStart: UnitPoint = [start[0], north + side * (DECK_HALF_WIDTH - RAIL_HALF_WIDTH)]
    const railEnd: UnitPoint = [end[0], railStart[1]]
    const railTop = (point: UnitPoint) => topHeightAt(point) + RAIL_HEIGHT
    addSlantedBox(structure, { start: railStart, end: railEnd, halfWidth: RAIL_HALF_WIDTH, bottomHeightAt: topHeightAt, topHeightAt: railTop, sideColor: RAIL_COLOR, topColor: RAIL_COLOR })
  }
}

export function addBridge(structure: TriangleSoup, north: number) {
  asEntity('bridge', () => {
    SEGMENTS.forEach((segment) => addDeckSegment(structure, segment, north, segment.startHeight === segment.endHeight))
    for (const side of [-1, 1]) addLampPost(structure, [SEGMENTS[2].endEast + 1, north + side * LAMP_OFFSET])
  })
}
