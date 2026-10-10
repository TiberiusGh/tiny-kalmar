import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addLampPost, addMeadowGrass, addPad, addTrees, frameAt, PLAZA_LIFT } from '../../decor'
import { addBusStop, addLane, addPlanter, addSignpost } from '../../furniture'
import { addHouseRow } from '../../houseRows'
import type { PocketParts } from '../../pocketKit'
import { addBikeRack, addCar, addKiosk } from '../shared/streetProps'

const PLAZA_CENTRE: UnitPoint = [0, -6.4]
const CROSSING_EAST = 7.5
const LANE_HALF_WIDTH = 0.8

const COLORS = {
  taxi: new Color('#f2c744'),
  bus: new Color('#3e8e5a'),
  busWindow: new Color('#9bd0ea'),
  kioskWall: new Color('#f4e3b0'),
  kioskAwning: new Color('#d9544c'),
  barrierRed: new Color('#d63c3c'),
  barrierWhite: new Color('#f6f2e8'),
  platform: new Color('#d3cdbd'),
  shelter: new Color('#4d7f6a'),
}

const LANES: UnitPoint[][] = [
  [[-10.2, -0.9], [-8.5, -3], [-6.5, -4.7], [-4, -6.4], PLAZA_CENTRE],
  [[10.2, -0.9], [CROSSING_EAST, -1.5], [CROSSING_EAST, -3.6], [5.5, -5.2], [3.5, -6.4], PLAZA_CENTRE],
  [[0, 10.2], [0, 8.4], [4, 7.2], [CROSSING_EAST, 6], [CROSSING_EAST, 0], [CROSSING_EAST, -1.5]],
  [[-2, -10], [-2, -6.4], PLAZA_CENTRE],
]

function addLanes(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'cobble'))
}

function addLevelCrossing(parts: PocketParts) {
  for (const north of [1.15, 5.85]) {
    for (const side of [-1, 1]) {
      const post = frameAt([CROSSING_EAST + side * 1.1, north], 0.07, 0.07)
      prism(parts.structure, post, 0, 0.5, COLORS.barrierRed, COLORS.barrierRed)
      prism(parts.structure, post, 0.5, 1.05, COLORS.barrierWhite, COLORS.barrierRed)
    }
  }
}

function addSecondPlatform(parts: PocketParts) {
  const platform = frameAt([-2, 6.5], 4, 0.6)
  prism(parts.structure, platform, -0.2, 0.1, COLORS.platform, COLORS.platform)
  prism(parts.structure, frameAt([-3, 6.5], 1.2, 0.45), 1.7, 1.82, COLORS.shelter, COLORS.shelter)
  for (const along of [-4, -2]) prism(parts.structure, frameAt([along, 6.5], 0.06, 0.06), 0.1, 1.7, COLORS.platform, COLORS.platform)
  addBench(parts.structure, [-3, 6.5])
  addLampPost(parts.structure, [0.4, 6.5])
}

function addBus(parts: PocketParts) {
  const frame = frameAt([4.2, -9.2], 1.8, 0.55)
  prism(parts.structure, frame, 0.15, 1.5, COLORS.bus, COLORS.bus)
  prism(parts.details, frameAt([4.2, -8.64], 1.5, 0.01), 0.8, 1.2, COLORS.busWindow, COLORS.busWindow)
}

function addPlaza(parts: PocketParts) {
  addPad(parts.details, frameAt(PLAZA_CENTRE, 6.4, 1.9), PLAZA_LIFT, new Color('#eadcbd'))
  addBikeRack(parts, [-4.9, -5], 0, 4)
  addBikeRack(parts, [2.9, -5], 0, 4)
  addBench(parts.structure, [-1.2, -5], 180)
  addBench(parts.structure, [1.2, -5], 180)
  addKiosk(parts, [0.8, -8.9], 180, COLORS.kioskWall, COLORS.kioskAwning)
  addCar(parts, [-5.6, -7.9], 0, COLORS.taxi)
  addCar(parts, [-4, -7.9], 0, COLORS.taxi)
  addBusStop(parts.structure, [6, -7.9], 0)
  addBus(parts)
  for (const spot of [[-5.8, -5.3], [5.6, -4.6], [-0.4, -7.7]] as UnitPoint[]) addPlanter(parts.structure, spot)
  for (const spot of [[-5.6, -4.8], [5.6, -7.6], [-3.4, -7.4], [2.2, -7.6]] as UnitPoint[]) addLampPost(parts.structure, spot)
}

function addEntranceSigns(parts: PocketParts) {
  addSignpost(parts.structure, [1.2, 9.4])
  addSignpost(parts.structure, [9.2, 0.2])
  addSignpost(parts.structure, [-9.2, 0.4])
  addSignpost(parts.structure, [-0.6, -9.2])
}

function addHouses(parts: PocketParts) {
  addHouseRow(parts, { start: [-10.4, -8.3], headingDegrees: 0, widths: [2.2, 1.8], depth: 1.6, levels: [3, 2], palette: 'pastel' })
  addHouseRow(parts, { start: [-3.2, -10.4], headingDegrees: 180, widths: [2.1, 2.2, 2.3], depth: 1.6, levels: [2, 3, 2], palette: 'falu' })
  addHouseRow(parts, { start: [6.5, -10.4], headingDegrees: 180, widths: [2, 2.2, 1.9, 1.2], depth: 1.6, levels: [3, 2, 3, 2], palette: 'pastel' })
  addHouseRow(parts, { start: [8.9, -3.6], headingDegrees: 270, widths: [2, 2], depth: 1.5, levels: [3, 2], palette: 'ochre' })
  addHouseRow(parts, { start: [-8, 8.2], headingDegrees: 0, widths: [2.2, 2.2], depth: 1.6, levels: [3, 2], palette: 'pastel' })
  addHouseRow(parts, { start: [1.6, 9.2], headingDegrees: 0, widths: [2, 2], depth: 1.6, levels: [2, 3], palette: 'falu' })
}

export function addStationNeighbourhood(parts: PocketParts) {
  addLanes(parts)
  addPlaza(parts)
  addLevelCrossing(parts)
  addSecondPlatform(parts)
  addEntranceSigns(parts)
  addHouses(parts)
  addTrees(parts, [[-9.6, 4], [10.6, 7.4], [-10, 6.6]], 5100)
  addMeadowGrass(parts, frameAt([-9.4, 2], 1.5, 1.5), 40, 5201)
}
