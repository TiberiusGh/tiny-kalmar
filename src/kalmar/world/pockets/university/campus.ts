import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addDiscPad, addFlowerBed, addHedge, addLampPost, addMeadowGrass, addPad, addTrees, frameAt, LAWN_LIFT, PLAZA_LIFT } from '../../decor'
import { addBarrel, addBin, addBoat, addBollard, addCrates, addLane, addManholeCover, addMarketStall, addPlanter, SEA_LEVEL_HEIGHT } from '../../furniture'
import { addHouseRow } from '../../houseRows'
import type { PocketParts } from '../../pocketKit'
import { addBikeRack, addCafeTable } from '../shared/streetProps'

const LANE_HALF_WIDTH = 0.75
const CAMPUS_SQUARE: UnitPoint = [0, -6.4]
const MOORING_POSTS: UnitPoint[] = [
  [-3.2, 5.6],
  [-3.2, 6.4],
  [-3.4, 7.2],
]

const COLORS = {
  glass: new Color('#9bd0ea'),
  white: new Color('#b4b8bc'),
  roof: new Color('#8e98a3'),
  window: new Color('#5d86a8'),
  lawn: new Color('#8fd069'),
  tableTop: new Color('#d9544c'),
  quay: new Color('#b9b3a5'),
  quayEdge: new Color('#8d887e'),
  bollard: new Color('#3f4a52'),
  boats: ['#d9544c', '#4fa7d9', '#f5c542'],
  mooringPost: new Color('#2f7fd0'),
}

const LANES: UnitPoint[][] = [
  [
    [0, 8.5],
    [0, 4],
    [0, 0.4],
  ],
  [
    [8.2, 2.2],
    [5, 1.4],
    [2, 0.6],
    [0, 0.4],
  ],
  [
    [4.9, -6.9],
    [5.8, -4],
    [3.2, -1],
    [0, 0.4],
  ],
  [
    [0, 0.4],
    [-1.5, 1.5],
    [-2.6, 2.4],
  ],
]

const QUAY_BOLLARDS: UnitPoint[] = [
  [-2.05, 5.9],
  [-2.05, 6.3],
  [-2.05, 6.7],
  [-2.05, 7.1],
]

function addLanes(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'flagstone'))
}

function addModernBlock(parts: PocketParts, centre: UnitPoint, halfLength: number, halfWidth: number, levels: number) {
  const top = 0.2 + levels * 0.9
  asEntity('building', () => prism(parts.structure, frameAt(centre, halfLength, halfWidth), -0.3, top, COLORS.white, COLORS.roof))
  for (let level = 0; level < levels; level++) {
    const bottom = 0.45 + level * 0.9
    for (const side of [-1, 1]) {
      prism(
        parts.details,
        frameAt([centre[0], centre[1] + side * (halfWidth + 0.01)], halfLength - 0.3, 0.015),
        bottom,
        bottom + 0.5,
        COLORS.window,
        COLORS.window,
      )
    }
  }
  prism(parts.details, frameAt([centre[0] + halfLength + 0.01, centre[1]], 0.015, halfWidth - 0.2), 0.3, top - 0.3, COLORS.glass, COLORS.glass)
}

function addCafe(parts: PocketParts) {
  addHouseRow(parts, { start: [5.8, 5.2], headingDegrees: 0, widths: [2.2], depth: 1.3, levels: [2], palette: 'ochre' })
  addCafeTable(parts, [7.1, 4.3], COLORS.tableTop)
  addCafeTable(parts, [8.6, 4.3], COLORS.tableTop)
}

function addStudentLawn(parts: PocketParts) {
  addPad(parts.details, frameAt([7.6, -0.6], 1.2, 1), LAWN_LIFT, COLORS.lawn)
  addBench(parts.structure, [7.6, 0.6], 180)
  addBench(parts.structure, [7.6, -1.8], 0)
  addFlowerBed(parts, frameAt([7.6, -0.6], 0.6, 0.3), 7300)
}

function addWestCourtyard(parts: PocketParts) {
  addPad(parts.details, frameAt([-7.8, 0.4], 1.3, 1), LAWN_LIFT, COLORS.lawn)
  addBench(parts.structure, [-7.8, 1.6], 180)
  addBench(parts.structure, [-7.8, -0.8], 0)
  addFlowerBed(parts, frameAt([-7.8, 0.4], 0.6, 0.3), 7310)
}

function addCampusSquare(parts: PocketParts) {
  addPad(parts.details, frameAt(CAMPUS_SQUARE, 4.2, 1), PLAZA_LIFT, new Color('#e6dcc4'))
  addDiscPad(parts.details, [0, 0], 2.2, PLAZA_LIFT, new Color('#e6dcc4'))
  for (const along of [-3.6, 3.4]) addLampPost(parts.structure, [along, -6.6])
  addBench(parts.structure, [-1.8, -5.6], 180)
  addBench(parts.structure, [-1.8, -7.4], 0)
  addBikeRack(parts, [1.2, -7.8], 0, 6)
  addBikeRack(parts, [-3.4, -8.6], 0, 4)
  addBin(parts.structure, [-2.6, -5.6])
  addBin(parts.structure, [2.2, -5.5])
  addManholeCover(parts.details, [1.8, -6.4])
}

function addAtriumGardens(parts: PocketParts) {
  addFlowerBed(parts, frameAt([2.6, 1.8], 0.6, 0.45), 7320)
  addFlowerBed(parts, frameAt([-1.4, 4.4], 0.5, 0.35), 7321)
  addHedge(parts.structure, frameAt([-9.2, -2.6], 0.25, 1.2))
  addPlanter(parts.structure, [3.4, 3.2])
  addLampPost(parts.structure, [1.3, 6])
  addLampPost(parts.structure, [-1.3, 2.3])
}

function addWaterfront(parts: PocketParts) {
  addPad(parts.details, frameAt([-1.5, 6.4], 0.6, 2.2), PLAZA_LIFT, new Color('#e6dcc4'))
  for (const north of [5.4, 7.4]) asEntity('bollard', () => prism(parts.structure, frameAt([-1.8, north], 0.1, 0.1), 0, 0.4, COLORS.bollard, COLORS.bollard))
  QUAY_BOLLARDS.forEach((point) => addBollard(parts.structure, point))
  MOORING_POSTS.forEach((post) =>
    asEntity('mooringPost', () => prism(parts.structure, frameAt(post, 0.09, 0.09), SEA_LEVEL_HEIGHT - 0.3, 0.55, COLORS.mooringPost, COLORS.mooringPost)),
  )
  addBoat(parts.structure, [-5.2, 6.6], 90, 1.3)
  addBoat(parts.structure, [-4.4, 5.4], 80, 1.1)
  addMarketStall(parts.structure, frameAt([2.6, 6.6], 0.7, 0.4), new Color('#f5c542'))
  addCrates(parts.structure, [-1.4, 7.05])
  addBarrel(parts.structure, [-0.7, 7.5])
}

export function addCampus(parts: PocketParts) {
  addLanes(parts)
  addCampusSquare(parts)
  addModernBlock(parts, [8, -4], 1.1, 0.9, 2)
  addModernBlock(parts, [-6, -6.6], 1.2, 0.9, 3)
  addCafe(parts)
  addStudentLawn(parts)
  addWestCourtyard(parts)
  addAtriumGardens(parts)
  addWaterfront(parts)
  addTrees(
    parts,
    [
      [-9, 2.6],
      [-9.2, 4.4],
      [8.9, 0.3],
      [6.8, -7.4],
      [-2.8, 8.6],
    ],
    7100,
  )
  addMeadowGrass(parts, frameAt([-9, 2.4], 1, 1), 30, 7201)
}
