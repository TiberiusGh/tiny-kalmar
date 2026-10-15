import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { addDoor, addWindowRow } from '../../../buildings/facade'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const WING_CENTRE: UnitPoint = [-2.9, -4.7]
const WING_HALF_LENGTH = 1.9
const WING_HALF_WIDTH = 1
const WING_HEIGHT = 2.5
const WING_NORTH_FACE_Y = WING_CENTRE[1] + WING_HALF_WIDTH
const TOWER_CENTRE: UnitPoint = [-6.1, -3.2]
const TOWER_HALF_LENGTH = 0.9
const TOWER_HALF_WIDTH = 1.2
const TOWER_HEIGHT = 5.2
const STAIR_TOWER_CENTRE: UnitPoint = [-4.2, -3.1]

const COLORS = {
  brick: new Color('#b5583b'),
  plinth: new Color('#8f8b84'),
  whiteBand: new Color('#eeece6'),
  roofSlab: new Color('#6f7c88'),
  canopy: new Color('#f1f2ee'),
  post: new Color('#c9cfd3'),
  door: new Color('#4a7f9a'),
  stairGlass: new Color('#a9c6d6'),
  stairFrame: new Color('#5f7684'),
  plant: new Color('#9aa3aa'),
  louvre: new Color('#6c757c'),
  cross: new Color('#c8333a'),
}
const STAIR_BAND_SPACING = 0.55

const WING_WINDOWS = { bottomHeight: 0.5, width: 0.7, height: 0.6, spacing: 1.05 }
const TOWER_WINDOWS = { bottomHeight: 0.5, width: 0.55, height: 0.6, spacing: 0.8 }

function addBrickBlock(parts: PocketParts, centre: UnitPoint, halfLength: number, halfWidth: number, height: number) {
  const frame = frameAt(centre, halfLength, halfWidth)
  prism(parts.structure, frame, -0.3, 0.25, COLORS.plinth, COLORS.plinth)
  prism(parts.structure, frame, 0.25, height, COLORS.brick, COLORS.brick)
  prism(parts.structure, frameAt(centre, halfLength + 0.08, halfWidth + 0.08), height, height + 0.16, COLORS.roofSlab, COLORS.roofSlab)
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
}

function addWindowStoreys(parts: PocketParts, ring: UnitPoint[], row: typeof WING_WINDOWS, height: number, skippedSlot = -1) {
  for (let bottomHeight = row.bottomHeight; bottomHeight + row.height < height - 0.2; bottomHeight += 0.85) {
    addWindowRow(parts.details, ring[2], ring[3], { ...row, bottomHeight }, skippedSlot)
    addWindowRow(parts.details, ring[0], ring[1], { ...row, bottomHeight })
  }
}

function addWing(parts: PocketParts) {
  addBrickBlock(parts, WING_CENTRE, WING_HALF_LENGTH, WING_HALF_WIDTH, WING_HEIGHT)
  const ring = rectangleRing(frameAt(WING_CENTRE, WING_HALF_LENGTH, WING_HALF_WIDTH))
  addWindowStoreys(parts, ring, WING_WINDOWS, WING_HEIGHT, 1)
  addDoor(parts.details, ring[2], ring[3], 0.5, 1.1, 1, COLORS.door, COLORS.whiteBand)
  prism(parts.details, frameAt([WING_CENTRE[0], WING_NORTH_FACE_Y + 0.02], WING_HALF_LENGTH, 0.02), 1.75, 1.95, COLORS.whiteBand, COLORS.whiteBand)
  addEntranceCanopy(parts)
}

function addEntranceCanopy(parts: PocketParts) {
  const canopyY = WING_NORTH_FACE_Y + 0.4
  prism(parts.structure, frameAt([WING_CENTRE[0], canopyY], 0.9, 0.4), 1.5, 1.64, COLORS.canopy, COLORS.canopy)
  for (const side of [-1, 1]) prism(parts.structure, frameAt([WING_CENTRE[0] + side * 0.8, canopyY + 0.3], 0.05, 0.05), 0, 1.5, COLORS.post, COLORS.post)
}

function addTower(parts: PocketParts) {
  addBrickBlock(parts, TOWER_CENTRE, TOWER_HALF_LENGTH, TOWER_HALF_WIDTH, TOWER_HEIGHT)
  const ring = rectangleRing(frameAt(TOWER_CENTRE, TOWER_HALF_LENGTH, TOWER_HALF_WIDTH))
  addWindowStoreys(parts, ring, TOWER_WINDOWS, TOWER_HEIGHT)
  addWindowStoreys(parts, [ring[1], ring[2], ring[3], ring[0]], { ...TOWER_WINDOWS, spacing: 1.1 }, TOWER_HEIGHT)
  const stripeY = TOWER_CENTRE[1] + TOWER_HALF_WIDTH + 0.02
  prism(parts.details, frameAt([TOWER_CENTRE[0], stripeY], 0.35, 0.02), 0.5, TOWER_HEIGHT - 0.3, COLORS.whiteBand, COLORS.whiteBand)
}

function addStairTower(parts: PocketParts) {
  const frame = frameAt(STAIR_TOWER_CENTRE, 0.4, 0.6)
  prism(parts.structure, frame, -0.3, 3.3, COLORS.stairGlass, COLORS.stairFrame)
  for (let bandBottom = STAIR_BAND_SPACING; bandBottom < 3.3; bandBottom += STAIR_BAND_SPACING) {
    prism(parts.details, frameAt(STAIR_TOWER_CENTRE, 0.42, 0.62), bandBottom, bandBottom + 0.05, COLORS.stairFrame, COLORS.stairFrame)
  }
}

function addRoofPlant(parts: PocketParts) {
  const roofTop = TOWER_HEIGHT + 0.16
  prism(parts.structure, frameAt([TOWER_CENTRE[0], TOWER_CENTRE[1] - 0.25], 0.5, 0.55), roofTop, roofTop + 0.45, COLORS.plant, COLORS.roofSlab)
  prism(parts.details, frameAt([TOWER_CENTRE[0], TOWER_CENTRE[1] - 0.25], 0.52, 0.57), roofTop + 0.15, roofTop + 0.3, COLORS.louvre, COLORS.louvre)
}

function addHospitalCross(parts: PocketParts) {
  const faceY = TOWER_CENTRE[1] + TOWER_HALF_WIDTH + 0.03
  const signBottom = TOWER_HEIGHT - 0.95
  prism(parts.details, frameAt([TOWER_CENTRE[0], faceY], 0.3, 0.02), signBottom, signBottom + 0.6, COLORS.whiteBand, COLORS.whiteBand)
  prism(parts.details, frameAt([TOWER_CENTRE[0], faceY + 0.02], 0.07, 0.02), signBottom + 0.08, signBottom + 0.52, COLORS.cross, COLORS.cross)
  prism(parts.details, frameAt([TOWER_CENTRE[0], faceY + 0.02], 0.22, 0.02), signBottom + 0.23, signBottom + 0.37, COLORS.cross, COLORS.cross)
}

export function addMainComplex(parts: PocketParts) {
  asEntity('building', () => {
    addWing(parts)
    addTower(parts)
    addStairTower(parts)
    addRoofPlant(parts)
    addHospitalCross(parts)
  })
}
