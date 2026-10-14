import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { addDoor, addWindowRow, slotCount } from '../../../buildings/facade'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { hippedRoof, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const WALL_HEIGHT = 1.5
const ROOF_RISE = 0.8
const ROOF_OVERHANG = 0.05
const WALL_SINK = -0.3
const CHIMNEY_HALF_SIZE = 0.17
const WINDOW_ROW = { width: 0.2, height: 0.26, spacing: 0.55 }
const FIRST_WINDOW_HEIGHT = 0.4
const SECOND_WINDOW_HEIGHT = 0.85
const DOOR_WIDTH = 0.3
const DOOR_HEIGHT = 0.5

const COLORS = {
  facade: new Color('#d8b567'),
  roof: new Color('#9e4a36'),
  chimney: new Color('#b9b0a0'),
  chimneyCap: new Color('#7d776c'),
  door: new Color('#35566b'),
}

interface HouseBlock {
  centre: UnitPoint
  halfLength: number
  chimneyAlong: number[]
  hasDoor: boolean
}

const BLOCKS: HouseBlock[] = [
  { centre: [-1.35, 4.8], halfLength: 2.25, chimneyAlong: [-1.3, 0.5], hasDoor: true },
  { centre: [3.5, 4.8], halfLength: 1, chimneyAlong: [0], hasDoor: false },
]
const BLOCK_HALF_WIDTH = 1.3

function addChimneys(parts: PocketParts, block: HouseBlock) {
  const ridgeHeight = WALL_HEIGHT + ROOF_RISE
  for (const along of block.chimneyAlong) {
    const stack = frameAt([block.centre[0] + along, block.centre[1]], CHIMNEY_HALF_SIZE, CHIMNEY_HALF_SIZE)
    const cap = frameAt([block.centre[0] + along, block.centre[1]], CHIMNEY_HALF_SIZE * 1.4, CHIMNEY_HALF_SIZE * 1.4)
    prism(parts.structure, stack, ridgeHeight - 0.25, ridgeHeight + 0.55, COLORS.chimney, COLORS.chimney)
    prism(parts.structure, cap, ridgeHeight + 0.55, ridgeHeight + 0.62, COLORS.chimneyCap, COLORS.chimneyCap)
  }
}

function addWindowLevels(parts: PocketParts, start: UnitPoint, end: UnitPoint, skippedGroundSlot: number) {
  addWindowRow(parts.details, start, end, { ...WINDOW_ROW, bottomHeight: SECOND_WINDOW_HEIGHT })
  addWindowRow(parts.details, start, end, { ...WINDOW_ROW, bottomHeight: FIRST_WINDOW_HEIGHT }, skippedGroundSlot)
}

function addCourtyardFacade(parts: PocketParts, block: HouseBlock, start: UnitPoint, end: UnitPoint) {
  if (!block.hasDoor) return addWindowLevels(parts, start, end, -1)
  const slots = slotCount(start, end, WINDOW_ROW.spacing)
  const doorSlot = Math.floor(slots / 2)
  addWindowLevels(parts, start, end, doorSlot)
  addDoor(parts.details, start, end, (doorSlot + 0.5) / slots, DOOR_WIDTH, DOOR_HEIGHT, COLORS.door)
}

function addFacades(parts: PocketParts, block: HouseBlock, ring: UnitPoint[]) {
  addCourtyardFacade(parts, block, ring[0], ring[1])
  addWindowLevels(parts, ring[2], ring[3], -1)
}

function addBlock(parts: PocketParts, block: HouseBlock) {
  const frame = frameAt(block.centre, block.halfLength, BLOCK_HALF_WIDTH)
  const ring = rectangleRing(frame)
  prism(parts.structure, frame, WALL_SINK, WALL_HEIGHT, COLORS.facade, COLORS.facade)
  hippedRoof(parts.structure, frame, WALL_HEIGHT, ROOF_RISE, ROOF_OVERHANG, COLORS.roof)
  addChimneys(parts, block)
  addFacades(parts, block, ring)
  parts.footprints.push(...buildingFootprints(ring))
}

export function addMainHouse(parts: PocketParts) {
  asEntity('building', () => {
    BLOCKS.forEach((block) => addBlock(parts, block))
  })
}
