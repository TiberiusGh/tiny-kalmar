import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { addTerrace } from '../../terraces'
import { addTerraceRamp } from '../shared/terraceRamp'

const QUAY_CENTRE: UnitPoint = [1.4, -5.3]
const QUAY_HALF_LENGTH = 1.4
const QUAY_HALF_WIDTH = 0.6
const QUAY_HEIGHT = 0.35
const RAMP_RUN = 0.95
const QUAY_TOP_COLOR = new Color('#b9b3a5')
const RAMP_COLOR = new Color('#c9c2b1')

const westFaceEast = QUAY_CENTRE[0] - QUAY_HALF_LENGTH

export const RAISED_QUAY_ROUTE: UnitPoint[] = [
  [-1.2, -4.5],
  [westFaceEast - RAMP_RUN - 0.5, QUAY_CENTRE[1]],
  [westFaceEast - RAMP_RUN / 2, QUAY_CENTRE[1]],
  [westFaceEast + 0.5, QUAY_CENTRE[1]],
  [QUAY_CENTRE[0] + 0.6, QUAY_CENTRE[1]],
]

export function addRaisedQuay(parts: PocketParts) {
  const frame = frameAt(QUAY_CENTRE, QUAY_HALF_LENGTH, QUAY_HALF_WIDTH)
  addTerrace(parts, { frame, height: QUAY_HEIGHT, topColor: QUAY_TOP_COLOR, stairs: [] })
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
  addTerraceRamp(parts, {
    foot: [westFaceEast - RAMP_RUN, QUAY_CENTRE[1]],
    top: [westFaceEast, QUAY_CENTRE[1]],
    halfWidth: 0.45,
    height: QUAY_HEIGHT,
    color: RAMP_COLOR,
  })
}
