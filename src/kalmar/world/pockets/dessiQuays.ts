import { asEntity } from '../sceneEntities'
import { Color } from 'three'
import { prism } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { frameAt } from '../decor'
import { localSpace } from '../propShapes'
import { addFaceLabel } from '../signLabels'
import type { PocketParts } from '../pocketKit'
import {
  DESSI_DECK_HEIGHT_ABOVE_SEA,
  farjestadenQuayCentre,
  FARJESTADEN_QUAY_HALF_SIZE,
  FARJESTADEN_QUAY_HEADING_DEGREES,
  MAINLAND_QUAY_CENTRE,
  MAINLAND_QUAY_HEADING_DEGREES,
  MAINLAND_QUAY_HALF_SIZE,
  pointAlongFrame,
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
const POST_HALF_THICKNESS = 0.02
const POST_HALF_WIDTH = 0.04
const BOARD_HALF_THICKNESS = 0.03
const BOARD_HALF_WIDTH = 0.3
const BOARD_BOTTOM = 0.45
const BOARD_TOP = 0.85
const BOARD_CENTRE_HEIGHT = (BOARD_BOTTOM + BOARD_TOP) / 2
const BOARD_LABEL_WIDTH = 0.54
const LABEL_LINE_OFFSET = 0.09

function addBollards(parts: PocketParts, centre: UnitPoint, headingDegrees: number, along: number, halfWidth: number) {
  for (const side of [-1, 1]) {
    const position = pointAlongFrame(centre, headingDegrees, along, side * (halfWidth - 0.12))
    prism(
      parts.structure,
      frameAt(position, BOLLARD_HALF_SIZE, BOLLARD_HALF_SIZE, headingDegrees),
      QUAY_TOP_HEIGHT,
      QUAY_TOP_HEIGHT + BOLLARD_HEIGHT,
      COLORS.bollard,
      COLORS.bollard,
    )
  }
}

function addTimetableLabels(parts: PocketParts, position: UnitPoint, headingDegrees: number, destination: string) {
  const space = localSpace(position, headingDegrees, QUAY_TOP_HEIGHT)
  const lines = [
    { text: 'Dessi', height: BOARD_CENTRE_HEIGHT + LABEL_LINE_OFFSET },
    { text: `till ${destination}`, height: BOARD_CENTRE_HEIGHT - LABEL_LINE_OFFSET },
  ]
  for (const side of [1, -1]) {
    for (const { text, height } of lines) {
      addFaceLabel(parts.labels, space, {
        text,
        along: side * BOARD_HALF_THICKNESS,
        across: 0,
        height,
        faceAlong: side,
        faceAcross: 0,
        width: BOARD_LABEL_WIDTH,
        style: 'board',
      })
    }
  }
}

function addTimetableSign(parts: PocketParts, centre: UnitPoint, headingDegrees: number, along: number, across: number, destination: string) {
  const position = pointAlongFrame(centre, headingDegrees, along, across)
  asEntity('signpost', () => {
    prism(
      parts.structure,
      frameAt(position, POST_HALF_THICKNESS, POST_HALF_WIDTH, headingDegrees),
      QUAY_TOP_HEIGHT,
      QUAY_TOP_HEIGHT + BOARD_TOP,
      COLORS.signPost,
      COLORS.signPost,
    )
    prism(
      parts.structure,
      frameAt(position, BOARD_HALF_THICKNESS, BOARD_HALF_WIDTH, headingDegrees),
      QUAY_TOP_HEIGHT + BOARD_BOTTOM,
      QUAY_TOP_HEIGHT + BOARD_TOP,
      COLORS.signBoard,
      COLORS.signBoard,
    )
    addTimetableLabels(parts, position, headingDegrees, destination)
  })
}

function addQuay(parts: PocketParts, centre: UnitPoint, halfSize: UnitPoint, headingDegrees: number) {
  const [halfLength, halfWidth] = halfSize
  asEntity('quay', () => {
    prism(parts.structure, frameAt(centre, halfLength, halfWidth, headingDegrees), QUAY_BOTTOM_HEIGHT, QUAY_TOP_HEIGHT, COLORS.concrete, COLORS.concrete)
    const fenderCentre = pointAlongFrame(centre, headingDegrees, halfLength - FENDER_THICKNESS / 2, 0)
    prism(
      parts.structure,
      frameAt(fenderCentre, FENDER_THICKNESS / 2, halfWidth, headingDegrees),
      QUAY_BOTTOM_HEIGHT,
      QUAY_TOP_HEIGHT + 0.04,
      COLORS.timber,
      COLORS.timber,
    )
    addBollards(parts, centre, headingDegrees, halfLength - 0.25, halfWidth)
  })
}

export function addMainlandDessiQuay(parts: PocketParts) {
  addQuay(parts, MAINLAND_QUAY_CENTRE, MAINLAND_QUAY_HALF_SIZE, MAINLAND_QUAY_HEADING_DEGREES)
  addTimetableSign(parts, MAINLAND_QUAY_CENTRE, MAINLAND_QUAY_HEADING_DEGREES, -MAINLAND_QUAY_HALF_SIZE[0] + 0.15, 0.6, 'Färjestaden')
}

export function addFarjestadenDessiQuay(parts: PocketParts) {
  const [halfLength] = FARJESTADEN_QUAY_HALF_SIZE
  const centre = farjestadenQuayCentre()
  addQuay(parts, centre, FARJESTADEN_QUAY_HALF_SIZE, FARJESTADEN_QUAY_HEADING_DEGREES)
  addTimetableSign(parts, centre, FARJESTADEN_QUAY_HEADING_DEGREES, -halfLength + 0.15, 0.35, 'Kalmar')
}
