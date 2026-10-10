import { Color } from 'three'
import { addDoor } from '../../buildings/facade'
import { rectangleRing } from '../../buildings/orientedFrame'
import { prism } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { addBench, addLampPost, addMeadowGrass, addPad, addTrees, frameAt, PLAZA_LIFT } from '../decor'
import { addHouseRow } from '../houseRows'
import type { PocketKit, PocketParts } from '../pocketKit'

const MAIN_CENTRE: UnitPoint = [0, -2]
const MAIN_HALF_LENGTH = 4.6
const MAIN_HALF_WIDTH = 1.6
const MAIN_HEIGHT = 2.7
const ATRIUM_CENTRE: UnitPoint = [-0.8, 1.6]
const TOWER_CENTRE: UnitPoint = [-4.1, -2]
const TOWER_HEIGHT = 4.6
const QUAY_HEIGHT = 0.12
const BAY_SHORE = 5.95
const QUAY_SEAWARD_REACH = 1.8
const QUAY_LANDWARD_REACH = 2.4

const COLORS = {
  white: new Color('#f6f4ee'),
  band: new Color('#e1ddd0'),
  glass: new Color('#9bd0ea'),
  glassDark: new Color('#6fa9cc'),
  mullion: new Color('#fbfaf5'),
  roof: new Color('#8e98a3'),
  window: new Color('#5d86a8'),
  door: new Color('#5b3b2b'),
  plaza: new Color('#e6dcc4'),
  quay: new Color('#b9b3a5'),
  quayEdge: new Color('#8d887e'),
  bollard: new Color('#3f4a52'),
}

function addWindowBands(parts: PocketParts, centre: UnitPoint, halfLength: number, halfWidth: number, levels: number) {
  const frame = frameAt(centre, halfLength, halfWidth)
  for (let level = 0; level < levels; level++) {
    const bottom = 0.4 + level * 0.85
    for (const side of [-1, 1]) {
      prism(parts.details, frameAt([centre[0], centre[1] + side * (halfWidth + 0.01)], halfLength - 0.35, 0.015), bottom, bottom + 0.5, COLORS.window, COLORS.window)
    }
  }
  return frame
}

function addMainBlock(parts: PocketParts) {
  const frame = frameAt(MAIN_CENTRE, MAIN_HALF_LENGTH, MAIN_HALF_WIDTH)
  prism(parts.structure, frame, -0.3, MAIN_HEIGHT, COLORS.white, COLORS.roof)
  for (const level of [1, 2]) prism(parts.details, frameAt(MAIN_CENTRE, MAIN_HALF_LENGTH + 0.03, MAIN_HALF_WIDTH + 0.03), level * 0.9 - 0.04, level * 0.9 + 0.04, COLORS.band, COLORS.band)
  addWindowBands(parts, MAIN_CENTRE, MAIN_HALF_LENGTH, MAIN_HALF_WIDTH, 3)
  const ring = rectangleRing(frame)
  addDoor(parts.details, ring[0], ring[1], 0.5, 0.8, 1.1, COLORS.door)
}

function addTower(parts: PocketParts) {
  const frame = frameAt(TOWER_CENTRE, 1.1, 1.1)
  prism(parts.structure, frame, -0.3, TOWER_HEIGHT, COLORS.white, COLORS.roof)
  addWindowBands(parts, TOWER_CENTRE, 1.1, 1.1, 5)
}

function addAtrium(parts: PocketParts) {
  const frame = frameAt(ATRIUM_CENTRE, 2.6, 1.3)
  prism(parts.structure, frame, -0.3, 3.4, COLORS.glass, COLORS.roof)
  prism(parts.details, frameAt(ATRIUM_CENTRE, 2.62, 1.32), 1.6, 1.68, COLORS.mullion, COLORS.mullion)
  prism(parts.details, frameAt(ATRIUM_CENTRE, 2.62, 1.32), 2.6, 2.68, COLORS.mullion, COLORS.mullion)
  for (let column = -5; column <= 5; column++) {
    for (const side of [-1, 1]) prism(parts.details, frameAt([ATRIUM_CENTRE[0] + column * 0.5, ATRIUM_CENTRE[1] + side * 1.33], 0.025, 0.02), 0, 3.4, COLORS.mullion, COLORS.mullion)
  }
  prism(parts.details, frameAt([ATRIUM_CENTRE[0] + 2.62, ATRIUM_CENTRE[1]], 0.02, 1.2), 0.4, 3.2, COLORS.glassDark, COLORS.glassDark)
  prism(parts.structure, frameAt([ATRIUM_CENTRE[0], ATRIUM_CENTRE[1]], 2.9, 1.6), 3.4, 3.55, COLORS.white, COLORS.white)
}

function addQuay(parts: PocketParts) {
  const frontNorth = BAY_SHORE + QUAY_SEAWARD_REACH
  const halfDepth = (QUAY_SEAWARD_REACH + QUAY_LANDWARD_REACH) / 2
  const quay = frameAt([-0.8, frontNorth - halfDepth], 4.5, halfDepth)
  prism(parts.structure, quay, -1, QUAY_HEIGHT, COLORS.quay, COLORS.quay)
  prism(parts.structure, frameAt([-0.8, frontNorth - 0.12], 4.5, 0.12), QUAY_HEIGHT, QUAY_HEIGHT + 0.1, COLORS.quayEdge, COLORS.quayEdge)
  for (const along of [-4.2, -1.4, 1.4, 4.2]) prism(parts.structure, frameAt([-0.8 + along, frontNorth - 0.5], 0.1, 0.1), QUAY_HEIGHT, QUAY_HEIGHT + 0.3, COLORS.bollard, COLORS.bollard)
  addBench(parts.structure, [-3.8, BAY_SHORE - 1.8])
  addBench(parts.structure, [2.2, BAY_SHORE - 1.8])
}

function addSurroundings(parts: PocketParts) {
  addPad(parts.details, frameAt([0, -5.2], 6, 1.5), PLAZA_LIFT, COLORS.plaza)
  addPad(parts.details, frameAt([-0.8, 3.4], 3.4, 1.2), PLAZA_LIFT, COLORS.plaza)
  for (const along of [-5, -1.7, 1.7, 5]) addLampPost(parts.structure, [along, -6.5])
  addBench(parts.structure, [-2, -5.6], 180)
  addBench(parts.structure, [2.6, -5.6], 180)
  addHouseRow(parts, { start: [9.5, -8], headingDegrees: 90, widths: [2.1, 1.9, 2.3], depth: 1.6, levels: [3, 2, 3], palette: 'pastel' })
}

function build(parts: PocketParts) {
  addMainBlock(parts)
  addTower(parts)
  addAtrium(parts)
  addQuay(parts)
  addSurroundings(parts)
  addTrees(parts, [[-8.2, 0.4], [-7.4, 4.2], [7.6, 2.6], [8.4, -3.2], [5.8, 5.4]], 7100)
  addMeadowGrass(parts, frameAt([0, 0], 12, 7), 120, 7201)
}

export const university: PocketKit = {
  build,
  flatRadius: 12,
  places: {},
  waterBodies: [
    {
      points: [[-4.5, 11.5], [4, 12]],
      radii: [5.6, 6],
    },
  ],
}
