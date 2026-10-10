import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addLampPost, addTrees, frameAt } from '../../decor'
import { addFlagPole, addJetty, addLane, addSignpost } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { addBikeRack } from '../shared/streetProps'

const LANE_HALF_WIDTH = 0.75
const LIBRARY_CENTRE: UnitPoint = [-3.2, -5.2]
const LIBRARY_HEIGHT = 2.2

const COLORS = {
  mustard: new Color('#e0b84a'),
  glass: new Color('#9bd6e2'),
  roof: new Color('#c9a03c'),
}

const LANES: UnitPoint[][] = [
  [[-0.1, -5.9], [-0.3, -3], [-0.5, 0], [-1.7, 0.3]],
  [[-0.7, 5.9], [-0.6, 3], [-0.5, 0]],
]

function addLanes(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'flagstone'))
}

function addUniversityLibrary(parts: PocketParts) {
  const frame = frameAt(LIBRARY_CENTRE, 1.2, 0.8)
  prism(parts.structure, frame, -0.2, LIBRARY_HEIGHT, COLORS.mustard, COLORS.mustard)
  prism(parts.structure, frame, LIBRARY_HEIGHT, LIBRARY_HEIGHT + 0.12, COLORS.roof, COLORS.roof)
  prism(parts.details, frameAt([LIBRARY_CENTRE[0] + 1.22, LIBRARY_CENTRE[1]], 0.02, 0.6), 0.5, 1.8, COLORS.glass, COLORS.glass)
}

function addQuay(parts: PocketParts) {
  addJetty(parts.structure, [2.4, -2.2], [5.4, -2.2], 0.4)
  addFlagPole(parts.structure, [1.6, 1.6])
  addBench(parts.structure, [1.4, -3.2], 270)
  addBench(parts.structure, [1.4, 3.2], 270)
}

function addForecourt(parts: PocketParts) {
  addBikeRack(parts, [-1.4, 2.6], 90, 4)
  for (const spot of [[-0.9, -1.5], [-0.9, 1.9], [0.8, -5], [0.4, 5]] as UnitPoint[]) addLampPost(parts.structure, spot)
  addSignpost(parts.structure, [0.7, -5.6])
  addSignpost(parts.structure, [0.2, 5.6])
}

export function addSeaside(parts: PocketParts) {
  addLanes(parts)
  addUniversityLibrary(parts)
  addQuay(parts)
  addForecourt(parts)
  addTrees(parts, [[-6.3, -0.6], [-6.3, 3.4], [2.2, 6.1], [-4.4, 5.3]], 9100)
}
