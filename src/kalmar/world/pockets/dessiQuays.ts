import { Color } from 'three'
import { prism } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { frameAt } from '../decor'
import type { PocketParts } from '../pocketKit'
import {
  DESSI_DECK_HEIGHT_ABOVE_SEA,
  FARJESTADEN_QUAY_HALF_SIZE,
  FARJESTADEN_QUAY_HEADING_DEGREES,
  FARJESTADEN_QUAY_TIP,
  MAINLAND_QUAY_CENTRE,
  MAINLAND_QUAY_HEADING_DEGREES,
  MAINLAND_QUAY_HALF_SIZE,
} from './dessiBerths'

const COLORS = {
  concrete: new Color('#c4c0b2'),
  timber: new Color('#6b5640'),
  bollard: new Color('#2f3a42'),
  signBoard: new Color('#1ea3c4'),
  signPost: new Color('#e9ece8'),
}
const SEA_TO_GROUND = 0.3
export const QUAY_TOP_HEIGHT = DESSI_DECK_HEIGHT_ABOVE_SEA - SEA_TO_GROUND
const QUAY_BOTTOM_HEIGHT = -0.3
const FENDER_THICKNESS = 0.1
const BOLLARD_HALF_SIZE = 0.07
const BOLLARD_HEIGHT = 0.22

function pointAlongFrame(centre: UnitPoint, headingDegrees: number, along: number, across: number): UnitPoint {
  const heading = (headingDegrees * Math.PI) / 180
  const alongAxis = [Math.cos(heading), Math.sin(heading)]
  return [centre[0] + alongAxis[0] * along - alongAxis[1] * across, centre[1] + alongAxis[1] * along + alongAxis[0] * across]
}

function addBollards(parts: PocketParts, centre: UnitPoint, headingDegrees: number, along: number, halfWidth: number) {
  for (const side of [-1, 1]) {
    const position = pointAlongFrame(centre, headingDegrees, along, side * (halfWidth - 0.12))
    prism(parts.structure, frameAt(position, BOLLARD_HALF_SIZE, BOLLARD_HALF_SIZE, headingDegrees), QUAY_TOP_HEIGHT, QUAY_TOP_HEIGHT + BOLLARD_HEIGHT, COLORS.bollard, COLORS.bollard)
  }
}

function addTimetableSign(parts: PocketParts, centre: UnitPoint, headingDegrees: number, along: number, across: number) {
  const position = pointAlongFrame(centre, headingDegrees, along, across)
  prism(parts.structure, frameAt(position, 0.04, 0.04, headingDegrees), QUAY_TOP_HEIGHT, QUAY_TOP_HEIGHT + 0.75, COLORS.signPost, COLORS.signPost)
  prism(parts.structure, frameAt(position, 0.03, 0.26, headingDegrees), QUAY_TOP_HEIGHT + 0.5, QUAY_TOP_HEIGHT + 0.8, COLORS.signBoard, COLORS.signBoard)
}

function addQuay(parts: PocketParts, centre: UnitPoint, halfSize: UnitPoint, headingDegrees: number) {
  const [halfLength, halfWidth] = halfSize
  prism(parts.structure, frameAt(centre, halfLength, halfWidth, headingDegrees), QUAY_BOTTOM_HEIGHT, QUAY_TOP_HEIGHT, COLORS.concrete, COLORS.concrete)
  const fenderCentre = pointAlongFrame(centre, headingDegrees, halfLength - FENDER_THICKNESS / 2, 0)
  prism(parts.structure, frameAt(fenderCentre, FENDER_THICKNESS / 2, halfWidth, headingDegrees), QUAY_BOTTOM_HEIGHT, QUAY_TOP_HEIGHT + 0.04, COLORS.timber, COLORS.timber)
  addBollards(parts, centre, headingDegrees, halfLength - 0.25, halfWidth)
}

export function addMainlandDessiQuay(parts: PocketParts) {
  addQuay(parts, MAINLAND_QUAY_CENTRE, MAINLAND_QUAY_HALF_SIZE, MAINLAND_QUAY_HEADING_DEGREES)
  addTimetableSign(parts, MAINLAND_QUAY_CENTRE, MAINLAND_QUAY_HEADING_DEGREES, -MAINLAND_QUAY_HALF_SIZE[0] + 0.15, 0.6)
}

export function addFarjestadenDessiQuay(parts: PocketParts) {
  const [halfLength] = FARJESTADEN_QUAY_HALF_SIZE
  const centre = pointAlongFrame(FARJESTADEN_QUAY_TIP, FARJESTADEN_QUAY_HEADING_DEGREES, -halfLength, 0)
  addQuay(parts, centre, FARJESTADEN_QUAY_HALF_SIZE, FARJESTADEN_QUAY_HEADING_DEGREES)
  addTimetableSign(parts, centre, FARJESTADEN_QUAY_HEADING_DEGREES, -halfLength + 0.15, 0.35)
}
