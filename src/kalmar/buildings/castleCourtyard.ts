import { Color } from 'three'
import { addBarrel, addCrate, addWell } from './castleProps'
import type { CastleLayout } from './castleLayout'
import { circleRing, pointFromFrame, rectangleRing, type OrientedFrame } from './orientedFrame'
import { flatCap } from './primitives'
import type { TriangleSoup } from './triangleSoup'

const COBBLE_COLOR = new Color('#cbbf9f')
const PAVED_CIRCLE_COLOR = new Color('#e0d6bc')
const COBBLE_HEIGHT = 0.02
const PAVED_CIRCLE_HEIGHT = 0.03
const PAVED_CIRCLE_RADIUS = 1.05
const PAVED_CIRCLE_SEGMENTS = 20
const CORNER_INSET = 0.45
const WELL_INSET = 0.9
const BARREL_OFFSETS: [number, number][] = [[0, 0], [0.42, 0], [0.2, 0.38]]
const CRATE_SIZE = { halfSize: 0.2, height: 0.4 }

export function wellCentre(courtyard: OrientedFrame) {
  return pointFromFrame(courtyard, -(courtyard.halfLength - WELL_INSET), courtyard.halfWidth - WELL_INSET)
}

export function addCourtyard(structure: TriangleSoup, details: TriangleSoup, layout: CastleLayout) {
  const { courtyard } = layout
  flatCap(details, rectangleRing(courtyard), COBBLE_HEIGHT, COBBLE_COLOR)
  flatCap(details, circleRing(courtyard.centre, PAVED_CIRCLE_RADIUS, PAVED_CIRCLE_SEGMENTS, 0), PAVED_CIRCLE_HEIGHT, PAVED_CIRCLE_COLOR)
  addWell(structure, wellCentre(courtyard), courtyard)
  const cornerAlong = courtyard.halfLength - CORNER_INSET
  const cornerAcross = courtyard.halfWidth - CORNER_INSET
  for (const [alongOffset, acrossOffset] of BARREL_OFFSETS) {
    addBarrel(structure, pointFromFrame(courtyard, cornerAlong - alongOffset, cornerAcross - acrossOffset))
  }
  addCrate(structure, courtyard, cornerAlong - 0.9, cornerAcross - 0.1, CRATE_SIZE.halfSize, CRATE_SIZE.height)
  addCrate(structure, courtyard, cornerAlong - 0.9, cornerAcross - 0.1, CRATE_SIZE.halfSize * 0.75, CRATE_SIZE.height * 1.9)
}
