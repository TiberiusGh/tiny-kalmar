import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { addHouse } from '../../../buildings/houses'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { hippedRoof, prism } from '../../../buildings/primitives'
import type { BuildingStyle } from '../../../buildings/palette'
import { levelsToHeight } from '../../../projection'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addPad, frameAt, PLAZA_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const HALF_DEPTH = 1.3
const HALF_FRONT = 2.1
const WALL_HEIGHT = levelsToHeight(2)
const CENTRAL_BLOCK_HALF_FRONT = 0.9
const CENTRAL_BLOCK_EXTRA_HEIGHT = 0.6
const DOOR_NORTH_OFFSETS = [-0.55, 0, 0.55]
const WINDOW_NORTH_OFFSETS = [-1.5, -1, 1, 1.5]
const COLORS = {
  facade: new Color('#f2f2ee'),
  plinth: new Color('#8c928d'),
  roof: new Color('#6d6a5f'),
  redBrown: new Color('#6b2a28'),
  steps: new Color('#8c8a84'),
  lantern: new Color('#e8c25a'),
}

function theatreStyle(): BuildingStyle {
  return { facade: COLORS.facade, plinth: COLORS.plinth, roof: COLORS.roof, wallHeight: WALL_HEIGHT, seed: 77 }
}

function addTheatreBody(parts: PocketParts, centre: UnitPoint) {
  const outline = rectangleRing(frameAt(centre, HALF_FRONT, HALF_DEPTH, 90))
  addHouse(parts.structure, parts.details, outline, theatreStyle(), { hasChimney: false, hasDoor: false, roofShape: 'flat', streetFacing: [-1, 0] })
  parts.footprints.push(...buildingFootprints(outline))
}

function addCentralBlock(parts: PocketParts, centre: UnitPoint) {
  const blockFrame = frameAt([centre[0], centre[1]], CENTRAL_BLOCK_HALF_FRONT, HALF_DEPTH - 0.1, 90)
  prism(parts.structure, blockFrame, WALL_HEIGHT, WALL_HEIGHT + CENTRAL_BLOCK_EXTRA_HEIGHT, COLORS.facade, COLORS.facade)
  hippedRoof(parts.structure, frameAt(centre, CENTRAL_BLOCK_HALF_FRONT, HALF_DEPTH - 0.1, 90), WALL_HEIGHT + CENTRAL_BLOCK_EXTRA_HEIGHT, 0.45, 0.08, COLORS.roof)
}

function addFrontOpenings(parts: PocketParts, centre: UnitPoint) {
  const frontEast = centre[0] - HALF_DEPTH - 0.02
  DOOR_NORTH_OFFSETS.forEach((offset) => {
    prism(parts.details, frameAt([frontEast, centre[1] + offset], 0.02, 0.22), 0, 0.95, COLORS.redBrown, COLORS.redBrown)
    prism(parts.details, frameAt([frontEast - 0.01, centre[1] + offset], 0.02, 0.1), 0.95, 1.1, COLORS.redBrown, COLORS.redBrown)
    prism(parts.details, frameAt([frontEast - 0.05, centre[1] + offset + 0.3], 0.02, 0.03), 0.8, 1.15, COLORS.lantern, COLORS.lantern)
  })
  WINDOW_NORTH_OFFSETS.forEach((offset) => {
    prism(parts.details, frameAt([frontEast, centre[1] + offset], 0.02, 0.2), 1.35, 2.05, COLORS.redBrown, COLORS.redBrown)
  })
}

function addEntranceSteps(parts: PocketParts, centre: UnitPoint) {
  prism(parts.structure, frameAt([centre[0] - HALF_DEPTH - 0.35, centre[1]], 1.0, 0.35, 90), 0, 0.12, COLORS.steps, COLORS.steps)
}

export function addKalmarTheatre(parts: PocketParts, centre: UnitPoint) {
  asEntity('building', () => {
    addPad(parts.details, frameAt([centre[0] - HALF_DEPTH - 0.8, centre[1]], HALF_FRONT + 0.2, 1.1, 90), PLAZA_LIFT, COLORS.steps)
    addTheatreBody(parts, centre)
    addCentralBlock(parts, centre)
    addEntranceSteps(parts, centre)
    addFrontOpenings(parts, centre)
  })
}
