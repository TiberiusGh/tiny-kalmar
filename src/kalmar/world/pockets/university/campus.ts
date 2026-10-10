import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addFlowerBed, addHedge, addLampPost, addMeadowGrass, addPad, addTrees, frameAt, LAWN_LIFT, PLAZA_LIFT } from '../../decor'
import { addBarrel, addBoat, addCrates, addJetty, addLane, addMarketStall, addPlanter, addSignpost } from '../../furniture'
import { addHouseRow } from '../../houseRows'
import type { PocketParts } from '../../pocketKit'
import { addBikeRack, addCafeTable } from '../shared/streetProps'

const LANE_HALF_WIDTH = 0.75
const CAMPUS_SQUARE: UnitPoint = [0, -5.2]

const COLORS = {
  glass: new Color('#9bd0ea'),
  white: new Color('#f6f4ee'),
  roof: new Color('#8e98a3'),
  window: new Color('#5d86a8'),
  lawn: new Color('#8fd069'),
  tableTop: new Color('#d9544c'),
  quay: new Color('#b9b3a5'),
  quayEdge: new Color('#8d887e'),
  bollard: new Color('#3f4a52'),
  boats: ['#d9544c', '#4fa7d9', '#f5c542'],
}

const LANES: UnitPoint[][] = [
  [[-10.2, -0.3], [-7, -3.5], [-5, -5.2], CAMPUS_SQUARE],
  [[10.1, -1.3], [7, -3.5], [5, -5.2], CAMPUS_SQUARE],
  [[-5.7, -8.4], [-4, -6.3], [-2.5, -5.2]],
  [[-4.8, 9], [-6.2, 5.5], [-6.8, 1], [-7, -3.5]],
  [[7, -3.5], [5.8, 0.5], [3, 4.5], [0.25, 5.8]],
]

function addLanes(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'flagstone'))
}

function addModernBlock(parts: PocketParts, centre: UnitPoint, halfLength: number, halfWidth: number, levels: number) {
  const top = 0.2 + levels * 0.9
  prism(parts.structure, frameAt(centre, halfLength, halfWidth), -0.3, top, COLORS.white, COLORS.roof)
  for (let level = 0; level < levels; level++) {
    const bottom = 0.45 + level * 0.9
    for (const side of [-1, 1]) {
      prism(parts.details, frameAt([centre[0], centre[1] + side * (halfWidth + 0.01)], halfLength - 0.3, 0.015), bottom, bottom + 0.5, COLORS.window, COLORS.window)
    }
  }
  prism(parts.details, frameAt([centre[0] + halfLength + 0.01, centre[1]], 0.015, halfWidth - 0.2), 0.3, top - 0.3, COLORS.glass, COLORS.glass)
}

function addCafe(parts: PocketParts) {
  addHouseRow(parts, { start: [6.4, 5.4], headingDegrees: 0, widths: [2.4], depth: 1.5, levels: [2], palette: 'pastel' })
  addCafeTable(parts, [7.1, 4.3], COLORS.tableTop)
  addCafeTable(parts, [8.8, 4.3], COLORS.tableTop)
  addPlanter(parts.structure, [9.4, 5.6])
}

function addStudentLawn(parts: PocketParts) {
  addPad(parts.details, frameAt([8.4, 1.4], 1.7, 1.5), LAWN_LIFT, COLORS.lawn)
  addBench(parts.structure, [8.4, 0], 0)
  addBench(parts.structure, [8.4, 2.9], 180)
  addBench(parts.structure, [10, 1.4], 90)
  addFlowerBed(parts, frameAt([8.4, 1.4], 0.7, 0.4), 7300)
}

function addWestCourtyard(parts: PocketParts) {
  addPad(parts.details, frameAt([-3.8, 4.4], 1.4, 1.1), LAWN_LIFT, COLORS.lawn)
  addBench(parts.structure, [-3.8, 3.3], 0)
  addBench(parts.structure, [-3.8, 5.5], 180)
  addFlowerBed(parts, frameAt([-3.8, 4.4], 0.6, 0.35), 7310)
}

function addCampusSquare(parts: PocketParts) {
  addPad(parts.details, frameAt(CAMPUS_SQUARE, 6, 1.5), PLAZA_LIFT, new Color('#e6dcc4'))
  for (const along of [-5, -1.7, 1.7, 5]) addLampPost(parts.structure, [along, -6.5])
  addBench(parts.structure, [-2, -5.6], 180)
  addBench(parts.structure, [2.6, -5.6], 180)
  addBikeRack(parts, [0.4, -7.5], 0, 6)
  addBikeRack(parts, [-3.4, -9.4], 0, 4)
  addSignpost(parts.structure, [-8.8, 0.9])
  addSignpost(parts.structure, [8.8, -0.2])
}

function addAtriumGardens(parts: PocketParts) {
  addFlowerBed(parts, frameAt([3.5, 1.5], 0.6, 0.45), 7320)
  addFlowerBed(parts, frameAt([-5.6, 4.6], 0.4, 0.7), 7321)
  addHedge(parts.structure, frameAt([-8.8, 9.7], 1.4, 0.25))
  addHedge(parts.structure, frameAt([-9.6, 0], 0.25, 1.2))
  addPlanter(parts.structure, [4.6, 2.9])
  addBench(parts.structure, [-8.4, 6.4], 270)
}

function addWaterfront(parts: PocketParts) {
  prism(parts.structure, frameAt([0.25, 5.9], 3.25, 1.9), -1, 0.12, COLORS.quay, COLORS.quay)
  prism(parts.structure, frameAt([0.25, 7.68], 3.25, 0.12), 0.12, 0.22, COLORS.quayEdge, COLORS.quayEdge)
  for (const along of [-2.6, 0, 2.6]) prism(parts.structure, frameAt([0.25 + along, 7.3], 0.1, 0.1), 0.12, 0.42, COLORS.bollard, COLORS.bollard)
  addJetty(parts.structure, [1.8, 7.6], [1.8, 10.8], 0.4)
  addJetty(parts.structure, [-1.6, 7.6], [-1.6, 9.8], 0.35)
  addBoat(parts.structure, [3.2, 9.4], 90, 1.8, new Color(COLORS.boats[0]))
  addBoat(parts.structure, [0.2, 10.3], 80, 1.5, new Color(COLORS.boats[1]))
  addBoat(parts.structure, [-2.9, 9.1], 100, 1.6, new Color(COLORS.boats[2]))
  addBench(parts.structure, [-2.9, 5.2], 0)
  addLampPost(parts.structure, [3.3, 7.2])
  addLampPost(parts.structure, [-3, 7.2])
  addMarketStall(parts.structure, frameAt([-0.9, 4.9], 0.7, 0.4), new Color('#4fa7d9'))
  addMarketStall(parts.structure, frameAt([2.4, 4.9], 0.7, 0.4), new Color('#f5c542'))
  addCrates(parts.structure, [1.2, 6.9])
  addBarrel(parts.structure, [-0.5, 6.9])
  addPlanter(parts.structure, [3.1, 6])
}

export function addCampus(parts: PocketParts) {
  addLanes(parts)
  addCampusSquare(parts)
  addModernBlock(parts, [7.5, -7.2], 1.8, 0.9, 2)
  addModernBlock(parts, [-8, -7.2], 1.5, 0.9, 3)
  addCafe(parts)
  addStudentLawn(parts)
  addModernBlock(parts, [-9.4, 3.8], 1, 1, 1)
  addWestCourtyard(parts)
  addAtriumGardens(parts)
  addWaterfront(parts)
  addTrees(parts, [[-9.2, 1.4], [-9.4, 6.8], [10, -4.2], [10.6, 4.4], [-8.8, 8]], 7100)
  addMeadowGrass(parts, frameAt([9.5, -1], 1.5, 1.5), 40, 7201)
}
