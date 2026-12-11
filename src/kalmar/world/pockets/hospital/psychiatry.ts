import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { addDoor, addWindowRow } from '../../../buildings/facade'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const SOUTH_Y = -5.2
const NORTH_Y = -1.8
const BLOCK_CENTRE_Y = (SOUTH_Y + NORTH_Y) / 2
const BLOCK_HALF_DEPTH = (NORTH_Y - SOUTH_Y) / 2
const WALL_THICKNESS = 0.7
const COURTYARD_BLOCKS = [
  { westX: 0.2, eastX: 2.6 },
  { westX: 4, eastX: 6.4 },
]
const BUILDING_HEIGHT = 3.7
const HUB = { westX: 2.6, eastX: 4 }
const HUB_CENTRE_X = (HUB.westX + HUB.eastX) / 2
const GROUND_FLOOR_WINDOWS_START = 0.5
const ABOVE_CANOPY_WINDOWS_START = 2.05
const ROOF_THICKNESS = 0.16
const GLASS_LINK = { westX: -1, eastX: 0.2, centreY: -4.7, halfDepth: 0.4, height: 1.6 }
const CANOPY_HEIGHT = 1.6
const FIN_SPACING = 0.6
const FIN_HEIGHT_GAP = 0.3

const COLORS = {
  castConcrete: new Color('#f4f3ee'),
  plinth: new Color('#b9bec2'),
  greenRoof: new Color('#7fa35c'),
  goldScreen: new Color('#c9a448'),
  canopy: new Color('#e9edef'),
  post: new Color('#c9cfd3'),
  door: new Color('#3d6f8f'),
  trim: new Color('#ffffff'),
  linkGlass: new Color('#a9c6d6'),
  linkFrame: new Color('#5f7684'),
}

const WINDOW_ROW = { width: 0.7, height: 0.55, spacing: 0.95 }

function blockCentreX(block: { westX: number; eastX: number }): number {
  return (block.westX + block.eastX) / 2
}

function addSolid(parts: PocketParts, centre: UnitPoint, halfLength: number, halfWidth: number, height: number, roofColor: Color) {
  const frame = frameAt(centre, halfLength, halfWidth)
  prism(parts.structure, frame, -0.3, 0.2, COLORS.plinth, COLORS.plinth)
  prism(parts.structure, frame, 0.2, height, COLORS.castConcrete, COLORS.castConcrete)
  prism(parts.structure, frame, height, height + ROOF_THICKNESS, roofColor, roofColor)
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
}

function addCourtyardBlock(parts: PocketParts, block: { westX: number; eastX: number }) {
  const centreX = blockCentreX(block)
  const halfWidth = (block.eastX - block.westX) / 2
  const sideHalfDepth = BLOCK_HALF_DEPTH - WALL_THICKNESS
  const wallHalfDepth = WALL_THICKNESS / 2
  addSolid(parts, [centreX, SOUTH_Y + wallHalfDepth], halfWidth, wallHalfDepth, BUILDING_HEIGHT, COLORS.greenRoof)
  addSolid(parts, [centreX, NORTH_Y - wallHalfDepth], halfWidth, wallHalfDepth, BUILDING_HEIGHT, COLORS.greenRoof)
  addSolid(parts, [block.westX + wallHalfDepth, BLOCK_CENTRE_Y], wallHalfDepth, sideHalfDepth, BUILDING_HEIGHT, COLORS.greenRoof)
  addSolid(parts, [block.eastX - wallHalfDepth, BLOCK_CENTRE_Y], wallHalfDepth, sideHalfDepth, BUILDING_HEIGHT, COLORS.greenRoof)
}

function addStoreyWindows(parts: PocketParts, ring: UnitPoint[], height: number, firstRowHeight: number) {
  for (let bottomHeight = firstRowHeight; bottomHeight + WINDOW_ROW.height < height - 0.2; bottomHeight += 0.85) {
    const row = { ...WINDOW_ROW, bottomHeight }
    ring.forEach((corner, index) => addWindowRow(parts.details, corner, ring[(index + 1) % ring.length], row))
  }
}

function addGoldScreens(parts: PocketParts, centre: UnitPoint, halfLength: number, halfWidth: number, height: number) {
  const screenTop = height - FIN_HEIGHT_GAP
  for (let offset = -halfLength + 0.3; offset < halfLength - 0.2; offset += FIN_SPACING) {
    prism(parts.details, frameAt([centre[0] + offset, centre[1] + halfWidth + 0.04], 0.05, 0.04), 0.5, screenTop, COLORS.goldScreen, COLORS.goldScreen)
    prism(parts.details, frameAt([centre[0] + offset, centre[1] - halfWidth - 0.04], 0.05, 0.04), 0.5, screenTop, COLORS.goldScreen, COLORS.goldScreen)
  }
}

function addCourtyardBlockFacades(parts: PocketParts, block: { westX: number; eastX: number }) {
  const centre: UnitPoint = [blockCentreX(block), BLOCK_CENTRE_Y]
  const halfWidth = (block.eastX - block.westX) / 2
  addStoreyWindows(parts, rectangleRing(frameAt(centre, halfWidth, BLOCK_HALF_DEPTH)), BUILDING_HEIGHT, GROUND_FLOOR_WINDOWS_START)
  addGoldScreens(parts, centre, halfWidth, BLOCK_HALF_DEPTH, BUILDING_HEIGHT)
}

function addHub(parts: PocketParts) {
  const halfWidth = (HUB.eastX - HUB.westX) / 2
  addSolid(parts, [HUB_CENTRE_X, BLOCK_CENTRE_Y], halfWidth, BLOCK_HALF_DEPTH, BUILDING_HEIGHT, COLORS.greenRoof)
  const ring = rectangleRing(frameAt([HUB_CENTRE_X, BLOCK_CENTRE_Y], halfWidth, BLOCK_HALF_DEPTH))
  addDoor(parts.details, ring[2], ring[3], 0.5, 1.3, 1.1, COLORS.door, COLORS.trim)
  addStoreyWindows(parts, ring, BUILDING_HEIGHT, ABOVE_CANOPY_WINDOWS_START)
}

function addEntranceCanopy(parts: PocketParts) {
  prism(parts.structure, frameAt([HUB_CENTRE_X, NORTH_Y + 0.35], 0.95, 0.35), CANOPY_HEIGHT, CANOPY_HEIGHT + 0.14, COLORS.canopy, COLORS.canopy)
  for (const side of [-1, 1])
    prism(parts.structure, frameAt([HUB_CENTRE_X + side * 0.8, NORTH_Y + 0.55], 0.05, 0.05), 0, CANOPY_HEIGHT, COLORS.post, COLORS.post)
}

function addGlassLink(parts: PocketParts) {
  const centre: UnitPoint = [(GLASS_LINK.westX + GLASS_LINK.eastX) / 2, GLASS_LINK.centreY]
  const halfLength = (GLASS_LINK.eastX - GLASS_LINK.westX) / 2
  prism(parts.structure, frameAt(centre, halfLength, GLASS_LINK.halfDepth), -0.3, GLASS_LINK.height, COLORS.linkGlass, COLORS.linkFrame)
}

function addSurroundings(parts: PocketParts) {
  addBench(parts.structure, [1.4, NORTH_Y + 0.55], 0)
  addBench(parts.structure, [5.2, NORTH_Y + 0.55], 0)
}

export function addPsychiatryBuilding(parts: PocketParts) {
  asEntity('building', () => {
    COURTYARD_BLOCKS.forEach((block) => {
      addCourtyardBlock(parts, block)
      addCourtyardBlockFacades(parts, block)
    })
    addHub(parts)
    addEntranceCanopy(parts)
    addGlassLink(parts)
    addSurroundings(parts)
  })
}
