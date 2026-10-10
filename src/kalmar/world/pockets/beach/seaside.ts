import { Color } from 'three'
import { prism, pyramidRoof } from '../../../buildings/primitives'
import { rectangleRing } from '../../../buildings/orientedFrame'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addLampPost, addMeadowGrass, addTrees, frameAt } from '../../decor'
import { addBoat, addFlagPole, addJetty, addLane, addPlanter, addSignpost } from '../../furniture'
import { addHouseRow } from '../../houseRows'
import type { PocketParts } from '../../pocketKit'
import { addBikeRack, addKiosk } from '../shared/streetProps'

const LANE_HALF_WIDTH = 0.75
const HUT_CENTRES_NORTH = [-5.8, -4.6, -3.4, -2.2, 1.6]
const HUT_COLORS = ['#f06a8b', '#4fa7d9', '#f5c542', '#7cc576', '#b58be0', '#ff9d4d']
const NET_POSTS_NORTH = [-5.7, -3.3]
const NET_EAST = 0.5

const LANES: UnitPoint[][] = [
  [[-5, 8.9], [-6.4, 6], [-7, 0], [-7, -5.5], [-6, -7.5], [0, -8], [5.5, -8.6]],
  [[-7, 0], [0.4, 0]],
]

function addLanes(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'flagstone'))
}

function addChangingHuts(parts: PocketParts) {
  HUT_CENTRES_NORTH.forEach((north, index) => {
    const frame = frameAt([-5.2, north], 0.5, 0.45, 90)
    const color = new Color(HUT_COLORS[index % HUT_COLORS.length])
    prism(parts.structure, frame, 0, 1.2, color, color)
    pyramidRoof(parts.structure, rectangleRing(frame), 1.2, 0.35, 0.1, new Color('#f7f3e8'))
  })
}

function addVolleyballNet(parts: PocketParts) {
  const white = new Color('#f7f3e8')
  for (const north of NET_POSTS_NORTH) prism(parts.structure, frameAt([NET_EAST, north], 0.05, 0.05), 0, 1.9, white, white)
  prism(parts.details, frameAt([NET_EAST, -4.5], 0.02, 1.15), 1.1, 1.8, white, white)
}

function addSeafront(parts: PocketParts) {
  addJetty(parts.structure, [4.6, -5.2], [8.4, -5.2], 0.4)
  addJetty(parts.structure, [5.2, 3.6], [8, 3.6], 0.35)
  addBoat(parts.structure, [9.6, -3.8], 90, 1.8, new Color('#d9544c'))
  addBoat(parts.structure, [9, -6.6], 100, 1.5, new Color('#4fa7d9'))
  addBoat(parts.structure, [9.2, 5.6], 80, 1.7, new Color('#f5c542'))
  addFlagPole(parts.structure, [3.4, -1.6])
}

function addPromenadeFurniture(parts: PocketParts) {
  addKiosk(parts, [-5, 2.9], 90, new Color('#f4e3b0'), new Color('#4fa7d9'))
  addBikeRack(parts, [-8.6, 6.8], 90, 4)
  for (const spot of [[-6.2, -1.2], [-6.2, 4.6], [-6.4, -6.4], [3, -7.2]] as UnitPoint[]) addLampPost(parts.structure, spot)
  addBench(parts.structure, [-6.2, 1.6], 270)
  addBench(parts.structure, [-3.4, -7.2], 0)
  addPlanter(parts.structure, [-5.8, 7.6])
  addPlanter(parts.structure, [-4.2, 7.4])
  addSignpost(parts.structure, [-4, 8.4])
  addSignpost(parts.structure, [4.4, -8])
}

function addCottages(parts: PocketParts) {
  addHouseRow(parts, { start: [-8.6, -5], headingDegrees: 90, widths: [2, 2.2], depth: 1.5, levels: [2, 2], palette: 'pastel' })
  addHouseRow(parts, { start: [-8.6, 1.6], headingDegrees: 90, widths: [2, 1.8], depth: 1.5, levels: [3, 2], palette: 'falu' })
}

export function addSeaside(parts: PocketParts) {
  addLanes(parts)
  addChangingHuts(parts)
  addVolleyballNet(parts)
  addSeafront(parts)
  addPromenadeFurniture(parts)
  addCottages(parts)
  addTrees(parts, [[-9.4, 8], [-9.6, -7.4], [-9.8, -1.6]], 9100)
  addMeadowGrass(parts, frameAt([-9.6, 4], 1, 2), 30, 9201)
}
