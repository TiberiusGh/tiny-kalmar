import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addBlossomTree, addFlowerBed, addLampPost, addMeadowGrass, addPad, addTree, frameAt, PLAZA_LIFT } from '../../decor'
import { addCrates, addFence, addLane, addPlanter, addSignpost } from '../../furniture'
import { addHouseRow } from '../../houseRows'
import type { PocketParts } from '../../pocketKit'
import { addCafeTable, addParasol } from '../shared/streetProps'

const LANE_HALF_WIDTH = 0.75
export const SIDE_GATE_NORTH = -5.25

const LANES: UnitPoint[][] = [
  [[-10.2, -0.6], [-8, -3], [-6.5, SIDE_GATE_NORTH], [0, SIDE_GATE_NORTH]],
  [[10.2, -0.8], [8, -3], [6.5, SIDE_GATE_NORTH], [0, SIDE_GATE_NORTH]],
  [[-3.4, -9.6], [-1.2, -9.7], [0, -9.3], [0, -8.2]],
  [[-2.1, 10], [-3, 6], [-6, 3], [-7.4, -1.4], [-8, -3]],
]

const FRUIT_TREES: UnitPoint[] = [[-9.2, 3.4], [-9.6, 5.6], [9.6, 7.2], [10.4, -4.4], [-9.8, -7.6], [9.6, -7.8], [-6.8, -9.8], [6.4, -9.8], [-2.2, 4.3], [0.6, 4.3], [3.4, 4.3], [-0.8, 5.8], [2, 5.8], [4.8, 5.4]]

function addLanes(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'gravel'))
}

function addGardenCafe(parts: PocketParts) {
  addPad(parts.details, frameAt([7.8, 1.4], 2, 1.4), PLAZA_LIFT, new Color('#eadcbd'))
  addHouseRow(parts, { start: [6.6, 3.2], headingDegrees: 0, widths: [2.6], depth: 1.5, levels: [2], palette: 'ochre' })
  for (const table of [[6.8, 1], [8.8, 1], [7.8, 2.2]] as UnitPoint[]) addCafeTable(parts, table, new Color('#f6f2e8'))
  addParasol(parts, [7.8, 1.6], new Color('#d9544c'))
  addFence(parts.structure, [[5.6, -0.2], [5.6, 1.4]], 'picket')
  addFence(parts.structure, [[10, -0.2], [10, 3]], 'picket')
  addCrates(parts.structure, [9.8, 3.6])
}

function addNeighbours(parts: PocketParts) {
  addHouseRow(parts, { start: [-0.6, 7.4], headingDegrees: 0, widths: [2.2, 2, 2.2], depth: 1.5, levels: [2, 2, 3], palette: 'falu' })
  addHouseRow(parts, { start: [-9.4, 7.6], headingDegrees: 0, widths: [2.1, 2], depth: 1.5, levels: [2, 3], palette: 'pastel' })
  addHouseRow(parts, { start: [-10.4, -6.4], headingDegrees: 0, widths: [2, 1.8], depth: 1.4, levels: [2, 2], palette: 'falu' })
  addFence(parts.structure, [[-9.4, 6.7], [-5.3, 6.7]], 'wood')
  addFence(parts.structure, [[-0.6, 6.5], [5.4, 6.5]], 'wood')
}

function addOrchard(parts: PocketParts) {
  FRUIT_TREES.forEach((spot, index) => (index % 2 === 0 ? addTree(parts, spot, 8200 + index * 11) : addBlossomTree(parts, spot, 8200 + index * 11)))
  addBench(parts.structure, [-8.6, 4.4], 270)
  addBench(parts.structure, [-1.6, 3.5], 180)
  addBench(parts.structure, [1.9, 3.5], 180)
}

function addGateFurniture(parts: PocketParts) {
  addSignpost(parts.structure, [-8.8, -0.2])
  addSignpost(parts.structure, [8.8, -0.2])
  addSignpost(parts.structure, [-4.6, -9.2])
  addSignpost(parts.structure, [-3.4, 8.2])
  addLampPost(parts.structure, [-6.4, -4.2])
  addLampPost(parts.structure, [6.4, -4.2])
  addLampPost(parts.structure, [-1.2, -9])
  addPlanter(parts.structure, [1.4, -9.2])
  addPlanter(parts.structure, [-1.4, -8])
}

function addLawnBeds(parts: PocketParts) {
  const bedCentres: UnitPoint[] = [[-5.6, 2], [-4.8, 4.6], [5.4, 4.6], [-8.6, -3.4], [8.2, -3.8]]
  bedCentres.forEach((centre, index) => addFlowerBed(parts, frameAt(centre, 0.8, 0.5), 8400 + index))
}

export function addManorNeighbourhood(parts: PocketParts) {
  addLanes(parts)
  addGardenCafe(parts)
  addNeighbours(parts)
  addOrchard(parts)
  addGateFurniture(parts)
  addLawnBeds(parts)
  addMeadowGrass(parts, frameAt([6, 6.4], 2, 1.5), 40, 8301)
}
