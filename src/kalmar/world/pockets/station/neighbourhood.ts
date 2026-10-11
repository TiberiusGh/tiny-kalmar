import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addHedge, addLampPost, addPad, addTrees, frameAt, PLAZA_LIFT } from '../../decor'
import { addBin, addBollard, addBusStop, addCrossing, addLane, addManholeCover, addPlanter, addSignpost } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { addBikeRack } from '../shared/streetProps'

const LANE_HALF_WIDTH = 0.8
const BUS_BAY_CENTRES: UnitPoint[] = [[-4.9, -8], [-3.4, -8], [-1.9, -8]]
const BUS_COLORS = [new Color('#3e8e5a'), new Color('#3e8e5a'), new Color('#e8e2d0')]

const COLORS = {
  busWindow: new Color('#9bd0ea'),
  terminalRoof: new Color('#f3efe2'),
  terminalPost: new Color('#6b727c'),
  plaza: new Color('#eadcbd'),
}

const LANES: UnitPoint[][] = [
  [[5.3, 6.7], [3.4, 5.6], [3.4, 1.2], [1.5, 0.3], [0, 0]],
  [[-4.2, 7.4], [-3.4, 5.6], [-3.4, 1], [-2, 0.4], [0, 0]],
  [[2.3, -8.2], [2.3, -5.6], [6.4, -5], [6.4, -0.3], [5, 0], [0, 0]],
  [[2.3, -5.6], [-6, -5.6], [-6, -4.7]],
]

const FORECOURT_BOLLARDS: UnitPoint[] = [[-0.6, -4.5], [0.4, -4.5], [4.8, -6.4], [5.6, -6.4]]
const BINS: UnitPoint[] = [[-1.0, -5.6], [-6.4, -6.6], [4.2, -4.6], [2.2, 1.8]]

function addLanes(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'cobble'))
}

function addBus(parts: PocketParts, centre: UnitPoint, color: Color) {
  const frame = frameAt(centre, 1.0, 0.5, 90)
  prism(parts.structure, frame, 0.15, 1.3, color, color)
  prism(parts.details, frameAt([centre[0] + 0.51, centre[1]], 0.01, 0.8), 0.7, 1.05, COLORS.busWindow, COLORS.busWindow)
}

function addBusTerminal(parts: PocketParts) {
  addPad(parts.details, frameAt([-3.6, -8], 2.6, 1.5), PLAZA_LIFT, new Color('#c9c2b2'))
  prism(parts.structure, frameAt([-4.2, -6.6], 3, 0.5), 2, 2.12, COLORS.terminalRoof, COLORS.terminalRoof)
  for (const along of [-7.14, -1.26]) {
    for (const north of [-6.16, -7.04]) prism(parts.structure, frameAt([along, north], 0.06, 0.06), 0, 2, COLORS.terminalPost, COLORS.terminalPost)
  }
  BUS_BAY_CENTRES.forEach((centre, index) => addBus(parts, [centre[0], -7.9], BUS_COLORS[index]))
  addBusStop(parts.structure, [-7, -6], 0)
}

function addStationForecourt(parts: PocketParts) {
  addPad(parts.details, frameAt([1.5, -5.6], 5, 0.9), PLAZA_LIFT, COLORS.plaza)
  addBikeRack(parts, [3.4, -6.9], 0, 4)
  addBench(parts.structure, [-1.6, -5.1], 180)
  addPlanter(parts.structure, [0.6, -5.2])
  for (const spot of [[1.2, -6.1], [4.6, -4.4]] as UnitPoint[]) addLampPost(parts.structure, spot)
}

function addRoadFurniture(parts: PocketParts) {
  FORECOURT_BOLLARDS.forEach((point) => addBollard(parts.structure, point))
  BINS.forEach((point) => addBin(parts.structure, point))
  addCrossing(parts.details, [2.3, -7.4], [2.3, -6.0], 0.8)
  addManholeCover(parts.details, [0.8, -7])
  addManholeCover(parts.details, [-1, 2.8])
}

function addTrackSideHedges(parts: PocketParts) {
  addHedge(parts.structure, frameAt([-5, 6.1], 1.5, 0.2))
  addHedge(parts.structure, frameAt([0.2, 6.1], 1.3, 0.2))
  addHedge(parts.structure, frameAt([6.8, 6.1], 1.2, 0.2))
}

function addEntranceSigns(parts: PocketParts) {
  addSignpost(parts.structure, [6.3, 6.4])
  addSignpost(parts.structure, [-5.4, 7])
  addSignpost(parts.structure, [3.3, -8.4])
}

export function addStationNeighbourhood(parts: PocketParts) {
  addLanes(parts)
  addBusTerminal(parts)
  addStationForecourt(parts)
  addRoadFurniture(parts)
  addTrackSideHedges(parts)
  addEntranceSigns(parts)
  addTrees(parts, [[-8, 3], [-7.2, 6.4], [7, 6.2], [8, -3.5], [8, -5.8], [-8.2, -3], [0.5, 8.4]], 5100)
}
