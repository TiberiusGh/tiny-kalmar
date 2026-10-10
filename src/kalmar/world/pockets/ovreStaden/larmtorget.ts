import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addLampPost, frameAt } from '../../decor'
import { addMarketStall, addPlanter, addSquare } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const FOUNTAIN_CENTRE: UnitPoint = [-1.8, 1.4]
const CAFE_TABLES: UnitPoint[] = [[2.4, -1.5], [3.6, -0.7], [1.6, -2.7]]
const MARKET_STALLS = [
  { centre: [-3.9, 0.3] as UnitPoint, awning: '#e2674f' },
  { centre: [-3.9, -1.0] as UnitPoint, awning: '#4f9be2' },
  { centre: [-3.4, 2.4] as UnitPoint, awning: '#f2c744' },
]

const COLORS = {
  stone: new Color('#d8d0bd'),
  stoneDark: new Color('#b0a893'),
  water: new Color('#7fc8e8'),
  statue: new Color('#c9a35a'),
  tableTop: new Color('#f4efe2'),
  tablePole: new Color('#5a5f66'),
  umbrellas: ['#e2674f', '#f2c744', '#4f9be2'].map((hex) => new Color(hex)),
}

function addFountain(parts: PocketParts) {
  const basin = [{ radius: 1.0, height: 0 }, { radius: 1.0, height: 0.34 }, { radius: 0.85, height: 0.34 }, { radius: 0.85, height: 0.18 }]
  lathe(parts.structure, FOUNTAIN_CENTRE, basin, 10, COLORS.stone)
  lathe(parts.structure, FOUNTAIN_CENTRE, [{ radius: 0.85, height: 0.26 }, { radius: 0, height: 0.26 }], 10, COLORS.water)
  const column = [{ radius: 0.3, height: 0.18 }, { radius: 0.2, height: 0.5 }, { radius: 0.14, height: 1.1 }, { radius: 0.34, height: 1.25 }, { radius: 0.18, height: 1.35 }]
  lathe(parts.structure, FOUNTAIN_CENTRE, column, 8, COLORS.stoneDark)
  lathe(parts.structure, FOUNTAIN_CENTRE, [{ radius: 0.16, height: 1.35 }, { radius: 0.2, height: 1.6 }, { radius: 0.12, height: 1.85 }, { radius: 0, height: 1.95 }], 8, COLORS.statue)
}

function addCafeTable(parts: PocketParts, centre: UnitPoint, umbrellaColor: Color) {
  lathe(parts.structure, centre, [{ radius: 0.03, height: 0 }, { radius: 0.03, height: 1.05 }], 6, COLORS.tablePole)
  lathe(parts.structure, centre, [{ radius: 0.32, height: 0.52 }, { radius: 0.32, height: 0.57 }, { radius: 0, height: 0.57 }], 8, COLORS.tableTop)
  lathe(parts.structure, centre, [{ radius: 0.7, height: 0.95 }, { radius: 0.3, height: 1.2 }, { radius: 0, height: 1.28 }], 8, umbrellaColor)
  addBench(parts.structure, [centre[0] + 0.55, centre[1]], 90)
}

function addMarketStalls(parts: PocketParts) {
  MARKET_STALLS.forEach((stall) => addMarketStall(parts.structure, frameAt(stall.centre, 0.7, 0.5, 90), new Color(stall.awning)))
}

export function addLarmtorget(parts: PocketParts) {
  addSquare(parts.details, frameAt([0, 0.2], 4.4, 3.4), 'cobble')
  addFountain(parts)
  CAFE_TABLES.forEach((table, index) => addCafeTable(parts, table, COLORS.umbrellas[index]))
  addMarketStalls(parts)
  addPlanter(parts.structure, [-0.2, 2.9])
  addPlanter(parts.structure, [1.2, -3.2], 90)
  addBench(parts.structure, [-0.4, -3.5], 0)
  addBench(parts.structure, [1.0, 3.3], 180)
  addLampPost(parts.structure, [-2.9, 3.1])
  addLampPost(parts.structure, [2.9, 2.6])
  addLampPost(parts.structure, [-3.0, -2.2])
  addLampPost(parts.structure, [3.4, -3.0])
}
