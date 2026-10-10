import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addLampPost, addTrees, frameAt } from '../../decor'
import { addBike, addFlagPole, addMarketStall, addPlanter, addSignpost } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const STONE = new Color('#cfc4ad')
const WATER = new Color('#8cc7d8')
const FLAG_BLUE = new Color('#2f6fb0')
const FLAG_YELLOW = new Color('#f2c744')
const TABLE = new Color('#f3efe2')
const UMBRELLAS = [new Color('#c8353a'), new Color('#2f6fb0'), new Color('#e8a23a')]
const STALL_AWNINGS = ['#c8353a', '#2f6fb0', '#f2c744', '#4f9b55'].map((hex) => new Color(hex))

const STALLS: { centre: UnitPoint; heading: number }[] = [
  { centre: [3.3, -1.4], heading: 90 },
  { centre: [3.3, -2.6], heading: 90 },
  { centre: [-3.3, -2.9], heading: 90 },
]
const BENCHES: { centre: UnitPoint; heading: number }[] = [
  { centre: [-2.1, 3.1], heading: 0 },
  { centre: [-3.6, 1.6], heading: 90 },
  { centre: [2.6, 3.4], heading: 0 },
  { centre: [7.6, -1.2], heading: 0 },
  { centre: [5.6, -5.2], heading: 180 },
]
const LAMPS: UnitPoint[] = [[3.9, 0.9], [-2.3, -4], [2.6, -4], [-2.8, 5.3], [2.8, 5.3], [-4, -0.2], [4.6, -4.8], [8.4, -1.4], [-6, -4], [-4.3, 7.5]]
const CAFE_TABLES: UnitPoint[] = [[4.5, 4.55], [5.7, 4.55], [6.9, 4.55]]
const BIKES: { point: UnitPoint; heading: number }[] = [
  { point: [1.2, -4.7], heading: 0 },
  { point: [-1.8, -4.7], heading: 10 },
  { point: [7.4, -0.95], heading: 0 },
  { point: [-6.4, -2], heading: 0 },
]
const PLANTERS: UnitPoint[] = [[4.6, -1], [-3.9, -3.2], [8, -6.8], [4.6, 5], [-4, 9.5], [-5.2, -3.1], [1.9, -4.7]]
const TREES: UnitPoint[] = [[-4.4, -2.4], [7.4, -7], [1, -7.6], [-1.5, -8], [-10.5, 1.4], [-1.5, 11.2], [11, -1.5], [9.2, 8]]

function addFountain(parts: PocketParts, centre: UnitPoint) {
  lathe(parts.structure, centre, [{ radius: 1, height: -0.2 }, { radius: 1, height: 0.45 }, { radius: 0.85, height: 0.45 }], 10, STONE)
  lathe(parts.structure, centre, [{ radius: 0.85, height: 0.3 }, { radius: 0, height: 0.3 }], 10, WATER)
  lathe(parts.structure, centre, [{ radius: 0.2, height: 0.3 }, { radius: 0.15, height: 1.2 }, { radius: 0.5, height: 1.25 }, { radius: 0.4, height: 1.4 }, { radius: 0, height: 1.4 }], 8, STONE)
  lathe(parts.structure, centre, [{ radius: 0.12, height: 1.4 }, { radius: 0.02, height: 1.9 }], 6, WATER)
}

function addSwedishFlag(parts: PocketParts, poleBase: UnitPoint) {
  addFlagPole(parts.structure, poleBase)
  const clothCentre: UnitPoint = [poleBase[0] + 0.45, poleBase[1]]
  prism(parts.details, frameAt(clothCentre, 0.4, 0.02), 2.45, 3.0, FLAG_BLUE, FLAG_BLUE)
  prism(parts.details, frameAt(clothCentre, 0.4, 0.025), 2.68, 2.8, FLAG_YELLOW, FLAG_YELLOW)
  prism(parts.details, frameAt([clothCentre[0] - 0.15, clothCentre[1]], 0.07, 0.025), 2.45, 3.0, FLAG_YELLOW, FLAG_YELLOW)
}

function addCafeTable(parts: PocketParts, point: UnitPoint, umbrella: Color) {
  lathe(parts.structure, point, [{ radius: 0.04, height: 0 }, { radius: 0.04, height: 0.5 }, { radius: 0.3, height: 0.5 }, { radius: 0.3, height: 0.55 }], 6, TABLE)
  lathe(parts.structure, point, [{ radius: 0.03, height: 0.55 }, { radius: 0.03, height: 1.5 }], 4, TABLE)
  lathe(parts.structure, point, [{ radius: 0.7, height: 1.4 }, { radius: 0, height: 1.75 }], 6, umbrella)
}

export function addSquareProps(parts: PocketParts) {
  addFountain(parts, [-2, 1.6])
  addSwedishFlag(parts, [3, 1.4])
  STALLS.forEach((stall, index) => addMarketStall(parts.structure, frameAt(stall.centre, 0.5, 0.4, stall.heading), STALL_AWNINGS[index % STALL_AWNINGS.length]))
  BENCHES.forEach((bench) => addBench(parts.structure, bench.centre, bench.heading))
  LAMPS.forEach((point) => addLampPost(parts.structure, point))
  CAFE_TABLES.forEach((point, index) => addCafeTable(parts, point, UMBRELLAS[index % UMBRELLAS.length]))
  BIKES.forEach((bike) => addBike(parts.structure, bike.point, bike.heading))
  PLANTERS.forEach((point) => addPlanter(parts.structure, point))
  addSignpost(parts.structure, [3.2, -3.6], 20)
  addFountain(parts, [7.5, -4.4])
  addTrees(parts, TREES, 7100)
}
