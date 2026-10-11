import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { addTerrace } from '../../terraces'

const QUAY_CENTRE: UnitPoint = [1.4, -5.3]
const QUAY_HALF_LENGTH = 1.4
const QUAY_HALF_WIDTH = 0.6
const QUAY_HEIGHT = 0.35
const STAIR_RUN = 0.84
const STAIR_WIDTH = 0.9
const QUAY_TOP_COLOR = new Color('#b9b3a5')

const westFaceEast = QUAY_CENTRE[0] - QUAY_HALF_LENGTH

export const RAISED_QUAY_ROUTE: UnitPoint[] = [
  [-1.2, -4.5],
  [westFaceEast - STAIR_RUN - 0.5, QUAY_CENTRE[1]],
  [westFaceEast - STAIR_RUN / 2, QUAY_CENTRE[1]],
  [westFaceEast + 0.5, QUAY_CENTRE[1]],
  [QUAY_CENTRE[0] + 0.6, QUAY_CENTRE[1]],
]

export function addRaisedQuay(parts: PocketParts) {
  const frame = frameAt(QUAY_CENTRE, QUAY_HALF_LENGTH, QUAY_HALF_WIDTH)
  addTerrace(parts, { frame, height: QUAY_HEIGHT, topColor: QUAY_TOP_COLOR, stairs: [{ side: 'alongStart', offset: 0, width: STAIR_WIDTH }] })
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
}
