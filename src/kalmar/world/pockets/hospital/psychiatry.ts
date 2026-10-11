import { Color } from 'three'
import { addDoor, addWindowRow } from '../../../buildings/facade'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import { addBench } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const BUILDING_CENTRE: UnitPoint = [3.3, -2.6]
const BUILDING_HALF_LENGTH = 3
const BUILDING_HALF_WIDTH = 1.4
const WALL_HEIGHT = 2.5
const ROOF_SLAB_TOP = 2.68
const CANOPY_HEIGHT = 1.55
const NORTH_FACE_Y = BUILDING_CENTRE[1] + BUILDING_HALF_WIDTH

const COLORS = {
  wall: new Color('#f5f5f1'),
  roofSlab: new Color('#6f7c88'),
  plinth: new Color('#b9bec2'),
  canopy: new Color('#e9edef'),
  post: new Color('#c9cfd3'),
  door: new Color('#3d6f8f'),
  trim: new Color('#ffffff'),
  signBoard: new Color('#2f7a8c'),
  signText: new Color('#ffffff'),
  glassBand: new Color('#4b6f8a'),
}

const GROUND_FLOOR_WINDOWS = { bottomHeight: 0.35, width: 0.95, height: 0.95, spacing: 1.25 }
const UPPER_FLOOR_WINDOWS = { bottomHeight: 1.5, width: 0.95, height: 0.8, spacing: 1.25 }

function addWalls(parts: PocketParts) {
  const frame = frameAt(BUILDING_CENTRE, BUILDING_HALF_LENGTH, BUILDING_HALF_WIDTH)
  prism(parts.structure, frame, -0.3, 0.2, COLORS.plinth, COLORS.plinth)
  prism(parts.structure, frame, 0.2, WALL_HEIGHT, COLORS.wall, COLORS.wall)
  prism(parts.structure, frameAt(BUILDING_CENTRE, BUILDING_HALF_LENGTH + 0.08, BUILDING_HALF_WIDTH + 0.08), WALL_HEIGHT, ROOF_SLAB_TOP, COLORS.roofSlab, COLORS.roofSlab)
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
}

function addWindows(parts: PocketParts) {
  const ring = rectangleRing(frameAt(BUILDING_CENTRE, BUILDING_HALF_LENGTH, BUILDING_HALF_WIDTH))
  addWindowRow(parts.details, ring[0], ring[1], GROUND_FLOOR_WINDOWS)
  addWindowRow(parts.details, ring[0], ring[1], UPPER_FLOOR_WINDOWS)
  addWindowRow(parts.details, ring[2], ring[3], GROUND_FLOOR_WINDOWS, 2)
  addWindowRow(parts.details, ring[2], ring[3], UPPER_FLOOR_WINDOWS)
  addWindowRow(parts.details, ring[1], ring[2], GROUND_FLOOR_WINDOWS)
  addWindowRow(parts.details, ring[3], ring[0], GROUND_FLOOR_WINDOWS)
}

function addEntrance(parts: PocketParts) {
  const entranceX = BUILDING_CENTRE[0]
  const ring = rectangleRing(frameAt(BUILDING_CENTRE, BUILDING_HALF_LENGTH, BUILDING_HALF_WIDTH))
  addDoor(parts.details, ring[2], ring[3], 0.5, 1.3, 1.1, COLORS.door, COLORS.trim)
  prism(parts.structure, frameAt([entranceX, NORTH_FACE_Y + 0.35], 1.1, 0.4), CANOPY_HEIGHT, CANOPY_HEIGHT + 0.14, COLORS.canopy, COLORS.canopy)
  for (const side of [-1, 1]) prism(parts.structure, frameAt([entranceX + side * 0.95, NORTH_FACE_Y + 0.6], 0.05, 0.05), 0, CANOPY_HEIGHT, COLORS.post, COLORS.post)
}

function addSign(parts: PocketParts) {
  const signCentre: UnitPoint = [BUILDING_CENTRE[0], NORTH_FACE_Y + 0.025]
  prism(parts.structure, frameAt(signCentre, 1.3, 0.025), 1.85, 2.3, COLORS.signBoard, COLORS.signBoard)
  const letterCount = 9
  for (let letter = 0; letter < letterCount; letter++) {
    const letterX = signCentre[0] - 1.0 + letter * 0.25
    prism(parts.details, frameAt([letterX, signCentre[1] + 0.03], 0.07, 0.01), 1.97, 2.18, COLORS.signText, COLORS.signText)
  }
}

function addSurroundings(parts: PocketParts) {
  addBench(parts.structure, [1.2, NORTH_FACE_Y + 0.55], 0)
  addBench(parts.structure, [5.4, NORTH_FACE_Y + 0.55], 0)
}

export function addPsychiatryBuilding(parts: PocketParts) {
  addWalls(parts)
  addWindows(parts)
  addEntrance(parts)
  addSign(parts)
  addSurroundings(parts)
}
