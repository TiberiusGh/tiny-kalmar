import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addLampPost, addTrees, frameAt } from '../../decor'
import { addBike, addBin, addBollard, addFlagPole, addManholeCover, addMarketStall, addPlanter, addSignpost } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const FLAG_BLUE = new Color('#2f6fb0')
const FLAG_YELLOW = new Color('#f2c744')
const STALL_AWNINGS = ['#c8353a', '#2f6fb0', '#f2c744'].map((hex) => new Color(hex))

const STALLS: UnitPoint[] = [[-2.6, -4.4], [-1.3, -4.4]]
const BENCHES: { centre: UnitPoint; heading: number }[] = [
  { centre: [-2.5, 5.4], heading: 0 },
  { centre: [2.5, 5.4], heading: 0 },
  { centre: [5.6, -4.2], heading: 0 },
]
const LAMPS: UnitPoint[] = [
  [-4.1, 4.6], [4.1, 4.6], [-4.1, -4.6], [4.1, -3.7], [9, -0.4], [6.1, -3.6], [-7.2, -3.6], [-4.1, 0.2], [1.6, -9], [-9, 2.4],
]
const PLANTERS: UnitPoint[] = [[-4.2, -0.5], [4.6, 1], [0.4, 6]]
const TREES: UnitPoint[] = [
  [-7.2, -2.7], [-11, 2], [-1.5, -9.4], [11.4, -5.5], [12, 2.2], [7.9, -6.6], [0.5, -11.5], [11, 6], [-11.5, 6], [-9, -9],
]

const BOLLARDS: UnitPoint[] = [[-3.4, 5.9], [-2.6, 5.9], [3.4, 5.9], [2.6, 5.9]]
const BINS: UnitPoint[] = [[-3.1, 5.2], [3.1, 5.2], [4.6, -4.1]]
const MANHOLES: UnitPoint[] = [[0.8, 2.6], [-1.6, -1.8]]

function addSwedishFlag(parts: PocketParts, poleBase: UnitPoint) {
  addFlagPole(parts.structure, poleBase)
  const clothCentre: UnitPoint = [poleBase[0] + 0.45, poleBase[1]]
  prism(parts.details, frameAt(clothCentre, 0.4, 0.02), 2.45, 3.0, FLAG_BLUE, FLAG_BLUE)
  prism(parts.details, frameAt(clothCentre, 0.4, 0.025), 2.68, 2.8, FLAG_YELLOW, FLAG_YELLOW)
  prism(parts.details, frameAt([clothCentre[0] - 0.15, clothCentre[1]], 0.07, 0.025), 2.45, 3.0, FLAG_YELLOW, FLAG_YELLOW)
}

export function addSquareProps(parts: PocketParts) {
  addSwedishFlag(parts, [3, 1.4])
  STALLS.forEach((centre, index) => addMarketStall(parts.structure, frameAt(centre, 0.5, 0.4, 0), STALL_AWNINGS[index % STALL_AWNINGS.length]))
  BENCHES.forEach((bench) => addBench(parts.structure, bench.centre, bench.heading))
  LAMPS.forEach((point) => addLampPost(parts.structure, point))
  PLANTERS.forEach((point) => addPlanter(parts.structure, point))
  addBike(parts.structure, [-3.7, 0.9], 90)
  addSignpost(parts.structure, [3.4, -3.2], 20)
  BOLLARDS.forEach((point) => addBollard(parts.structure, point))
  BINS.forEach((point) => addBin(parts.structure, point))
  MANHOLES.forEach((point) => addManholeCover(parts.details, point))
  addTrees(parts, TREES, 7100)
}
