import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addLampPost, addTrees, frameAt } from '../../decor'
import { addBike, addBin, addBollard, addFlagPole, addManholeCover, addMarketStall, addPlanter } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const STALL_AWNINGS = ['#c8353a', '#2f6fb0', '#f2c744'].map((hex) => new Color(hex))

const STALLS: UnitPoint[] = [
  [-2.6, -4.4],
  [-1.3, -4.4],
]
const BENCHES: { centre: UnitPoint; heading: number }[] = [
  { centre: [-1.6, 5.8], heading: 180 },
  { centre: [5.6, -4.2], heading: 0 },
]
const LAMPS: UnitPoint[] = [
  [-4.1, 4.6],
  [4.1, 4.6],
  [-4.1, -4.6],
  [4.1, -3.7],
  [9, -0.4],
  [6.1, -3.6],
  [-7.2, -3.6],
  [-4.1, 0.2],
  [1.6, -9],
  [-9, 2.4],
]
const PLANTERS: UnitPoint[] = [
  [-4.2, -0.5],
  [4.6, 1],
]
const TREES: UnitPoint[] = [
  [-6.5, 4.5],
  [-11, 2],
  [-1.5, -9.4],
  [11.4, -5.5],
  [12, 2.2],
  [9.9, -8.1],
  [0.5, -11.5],
  [11, 6],
]

const BOLLARDS: UnitPoint[] = [
  [-3.4, 5.9],
  [-2.6, 5.9],
  [3.4, 5.9],
  [2.6, 5.9],
]
const BINS: UnitPoint[] = [
  [-4.2, 6.1],
  [4.2, 6.1],
  [4.6, -4.1],
]
const MANHOLES: UnitPoint[] = [
  [0.8, 2.6],
  [-1.6, -1.8],
]

export function addSquareProps(parts: PocketParts) {
  addFlagPole(parts.structure, [3, 1.4])
  STALLS.forEach((centre, index) => addMarketStall(parts.structure, frameAt(centre, 0.5, 0.4, 0), STALL_AWNINGS[index % STALL_AWNINGS.length]))
  BENCHES.forEach((bench) => addBench(parts.structure, bench.centre, bench.heading))
  LAMPS.forEach((point) => addLampPost(parts.structure, point))
  PLANTERS.forEach((point) => addPlanter(parts.structure, point))
  addBike(parts.structure, [-3.7, 0.9], 90)
  BOLLARDS.forEach((point) => addBollard(parts.structure, point))
  BINS.forEach((point) => addBin(parts.structure, point))
  MANHOLES.forEach((point) => addManholeCover(parts.details, point))
  addTrees(parts, TREES, 7100)
}
