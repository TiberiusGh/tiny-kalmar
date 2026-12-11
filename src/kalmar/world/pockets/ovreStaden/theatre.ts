import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { addArchedWindow, type ArchedWindow } from '../../../buildings/archedWindow'
import { addPedimentSlab } from '../../../buildings/cathedralFacade'
import { buildingFootprints } from '../../../buildings/footprints'
import { pointFromFrame, rectangleRing, subFrame, type OrientedFrame } from '../../../buildings/orientedFrame'
import { hippedRoof, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addPad, frameAt, PLAZA_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const HALF_DEPTH = 1.3
const HALF_FRONT = 2.1
const PLINTH_HEIGHT = 0.25
const WALL_HEIGHT = 2.2
const CORNICE_HEIGHT = 0.12
const CORNICE_OVERHANG = 0.07
const ROOF_RISE = 0.4
const CENTRAL_BLOCK_HALF_FRONT = 0.95
const CENTRAL_BLOCK_TOP = WALL_HEIGHT + 0.75
const FRONT_BAY_OFFSETS = [-1.6, -0.8, 0, 0.8, 1.6]
const DOOR_BAY_OFFSETS = [-0.8, 0, 0.8]
const SIDE_BAY_OFFSETS = [-0.65, 0, 0.65]
const BACK_BAY_OFFSETS = [-1.5, -0.5, 0.5, 1.5]
const GROUND_WINDOW = { bottom: 0.5, width: 0.32, height: 0.6, surround: 0.05 }
const DOOR = { bottom: PLINTH_HEIGHT, width: 0.4, height: 0.85, surround: 0.06 }
const UPPER_WINDOW = { bottom: 1.3, width: 0.34, height: 0.68, surround: 0.05 }
const CENTRAL_UPPER_WINDOW = { bottom: WALL_HEIGHT + 0.12, width: 0.22, height: 0.4, surround: 0.04 }
const LANTERN_OFFSETS = [-1.2, 1.2]
const COLORS = {
  facade: new Color('#f2f2ee'),
  plinth: new Color('#8c928d'),
  roof: new Color('#6d6a5f'),
  redBrown: new Color('#6b2a28'),
  glass: new Color('#34424d'),
  steps: new Color('#8c8a84'),
  lantern: new Color('#e8c25a'),
  trim: new Color('#e3e2da'),
  clockFace: new Color('#f7f5ec'),
  gilt: new Color('#d9b04a'),
}
const WINDOW_COLORS = { pane: COLORS.glass, surround: COLORS.redBrown }
const DOOR_COLORS = { pane: COLORS.redBrown, surround: COLORS.trim }

type Opening = Omit<ArchedWindow, 'centre' | 'facing'>

function bodyFrame(centre: UnitPoint) {
  return frameAt(centre, HALF_FRONT, HALF_DEPTH, 90)
}

function facingOf(frame: OrientedFrame, side: -1 | 1): UnitPoint {
  return [frame.acrossAxis[0] * side, frame.acrossAxis[1] * side]
}

function addLongFaceOpening(parts: PocketParts, frame: OrientedFrame, side: -1 | 1, along: number, opening: Opening, colors = WINDOW_COLORS) {
  addArchedWindow(parts.details, { ...opening, centre: pointFromFrame(frame, along, side * frame.halfWidth), facing: facingOf(frame, side) }, colors)
}

function addEndFaceOpening(parts: PocketParts, frame: OrientedFrame, side: -1 | 1, across: number, opening: Opening) {
  const facing: UnitPoint = [frame.alongAxis[0] * side, frame.alongAxis[1] * side]
  addArchedWindow(parts.details, { ...opening, centre: pointFromFrame(frame, side * frame.halfLength, across), facing }, WINDOW_COLORS)
}

function addBody(parts: PocketParts, frame: OrientedFrame) {
  prism(parts.structure, subFrame(frame, [0, 0], [HALF_FRONT + 0.03, HALF_DEPTH + 0.03]), -0.3, PLINTH_HEIGHT, COLORS.plinth, COLORS.plinth)
  prism(parts.structure, frame, PLINTH_HEIGHT, WALL_HEIGHT, COLORS.facade, COLORS.facade)
  const cornice = subFrame(frame, [0, 0], [HALF_FRONT + CORNICE_OVERHANG, HALF_DEPTH + CORNICE_OVERHANG])
  prism(parts.structure, cornice, WALL_HEIGHT - CORNICE_HEIGHT, WALL_HEIGHT, COLORS.trim, COLORS.trim, true)
  hippedRoof(parts.structure, frame, WALL_HEIGHT, ROOF_RISE, 0.04, COLORS.roof)
  const firstFloorBand = subFrame(frame, [0, 0], [HALF_FRONT + 0.025, HALF_DEPTH + 0.025])
  prism(parts.structure, firstFloorBand, 1.12, 1.2, COLORS.trim, COLORS.trim, true)
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
}

function addCentralBlock(parts: PocketParts, frame: OrientedFrame) {
  const block = subFrame(frame, [0, 0], [CENTRAL_BLOCK_HALF_FRONT, HALF_DEPTH - 0.1])
  prism(parts.structure, block, WALL_HEIGHT - 0.2, CENTRAL_BLOCK_TOP, COLORS.facade, COLORS.facade)
  const cornice = subFrame(block, [0, 0], [CENTRAL_BLOCK_HALF_FRONT + CORNICE_OVERHANG, block.halfWidth + CORNICE_OVERHANG])
  prism(parts.structure, cornice, CENTRAL_BLOCK_TOP - CORNICE_HEIGHT, CENTRAL_BLOCK_TOP, COLORS.trim, COLORS.trim, true)
  hippedRoof(parts.structure, block, CENTRAL_BLOCK_TOP, 0.45, 0.06, COLORS.roof)
  addPedimentSlab(parts.structure, subFrame(frame, [0, 0], [CENTRAL_BLOCK_HALF_FRONT, block.halfWidth]), 1, {
    halfWidth: CENTRAL_BLOCK_HALF_FRONT + 0.05,
    baseHeight: CENTRAL_BLOCK_TOP,
    rise: 0.38,
    depth: 0.08,
    faceColor: COLORS.facade,
    edgeColor: COLORS.trim,
  })
  for (const along of [-0.5, 0.5]) addLongFaceOpening(parts, block, 1, along, CENTRAL_UPPER_WINDOW)
  const clockCentre = pointFromFrame(block, 0, block.halfWidth + 0.04)
  prism(parts.details, frameAt(clockCentre, 0.13, 0.025, 90), CENTRAL_BLOCK_TOP + 0.05, CENTRAL_BLOCK_TOP + 0.3, COLORS.gilt, COLORS.gilt)
  prism(parts.details, frameAt(clockCentre, 0.1, 0.035, 90), CENTRAL_BLOCK_TOP + 0.08, CENTRAL_BLOCK_TOP + 0.27, COLORS.clockFace, COLORS.clockFace)
}

function addFrontFacade(parts: PocketParts, frame: OrientedFrame) {
  for (const along of FRONT_BAY_OFFSETS) {
    addLongFaceOpening(parts, frame, 1, along, UPPER_WINDOW)
    if (DOOR_BAY_OFFSETS.includes(along)) addLongFaceOpening(parts, frame, 1, along, DOOR, DOOR_COLORS)
    else addLongFaceOpening(parts, frame, 1, along, GROUND_WINDOW)
  }
  for (const along of LANTERN_OFFSETS) {
    prism(parts.details, frameAt(pointFromFrame(frame, along, frame.halfWidth + 0.05), 0.04, 0.04, 90), 0.85, 1.05, COLORS.lantern, COLORS.redBrown)
  }
}

function addOtherFacades(parts: PocketParts, frame: OrientedFrame) {
  for (const along of BACK_BAY_OFFSETS) {
    addLongFaceOpening(parts, frame, -1, along, UPPER_WINDOW)
    addLongFaceOpening(parts, frame, -1, along, GROUND_WINDOW)
  }
  for (const side of [-1, 1] as const) {
    for (const across of SIDE_BAY_OFFSETS) {
      addEndFaceOpening(parts, frame, side, across, UPPER_WINDOW)
      addEndFaceOpening(parts, frame, side, across, GROUND_WINDOW)
    }
  }
}

function addEntranceSteps(parts: PocketParts, centre: UnitPoint) {
  prism(parts.structure, frameAt([centre[0] - HALF_DEPTH - 0.35, centre[1]], 1.0, 0.35, 90), 0, 0.12, COLORS.steps, COLORS.steps)
}

export function addKalmarTheatre(parts: PocketParts, centre: UnitPoint) {
  asEntity('building', () => {
    const frame = bodyFrame(centre)
    addPad(parts.details, frameAt([centre[0] - HALF_DEPTH - 0.8, centre[1]], HALF_FRONT + 0.2, 1.1, 90), PLAZA_LIFT, COLORS.steps)
    addBody(parts, frame)
    addCentralBlock(parts, frame)
    addFrontFacade(parts, frame)
    addOtherFacades(parts, frame)
    addEntranceSteps(parts, centre)
  })
}
