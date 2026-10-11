import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { addTerrace } from '../../terraces'
import { addTerraceTopPad } from '../shared/terraceTopPad'

export const TERRACE_CENTRE: UnitPoint = [-0.5, -11.8]
export const TERRACE_HEIGHT = 0.5
const TERRACE_HALF_LENGTH = 2.0
const TERRACE_HALF_WIDTH = 1.1
const STAIR_RUN = 0.84
const STAIR_WIDTH = 1.1
const COPING_TOP_HEIGHT = TERRACE_HEIGHT + 0.02
const LAWN_COLOR = new Color('#9ccf6b')

export const BANDSTAND_BASE_HEIGHT = COPING_TOP_HEIGHT

const eastFace = TERRACE_CENTRE[0] + TERRACE_HALF_LENGTH

export const BANDSTAND_TERRACE_ROUTE: UnitPoint[] = [
  [0, -9.9],
  [2.4, -10.4],
  [eastFace + STAIR_RUN + 0.6, TERRACE_CENTRE[1]],
  [eastFace + STAIR_RUN / 2, TERRACE_CENTRE[1]],
  [eastFace - 0.4, TERRACE_CENTRE[1]],
]

export function addBandstandTerrace(parts: PocketParts) {
  const frame = frameAt(TERRACE_CENTRE, TERRACE_HALF_LENGTH, TERRACE_HALF_WIDTH)
  addTerrace(parts, { frame, height: TERRACE_HEIGHT, topColor: LAWN_COLOR, stairs: [{ side: 'alongEnd', offset: 0, width: STAIR_WIDTH }] })
  addTerraceTopPad(parts, frame, TERRACE_HEIGHT, LAWN_COLOR)
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
}
