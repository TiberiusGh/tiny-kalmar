import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addLampPost, frameAt } from '../../decor'
import { addBin, addBollard, addManholeCover, addPlanter, addSquare } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const FOUNTAIN_CENTRE: UnitPoint = [-1.8, 1.7]
const CAFE_TABLES: UnitPoint[] = [
  [1.2, -2.4],
  [2.4, -1.9],
  [1.0, -3.7],
]

const COLORS = {
  basin: new Color('#4a6b58'),
  column: new Color('#3e5a4a'),
  water: new Color('#4c86a8'),
  statue: new Color('#5a4630'),
  tableTop: new Color('#f4efe2'),
  tablePole: new Color('#5a5f66'),
  umbrellas: ['#e2674f', '#f2c744', '#4f9be2'].map((hex) => new Color(hex)),
}

const BOLLARDS: UnitPoint[] = [
  [-3.4, 3.4],
  [2, 2.5],
  [3.4, -3.3],
  [-4.0, -2.0],
]

function addFountain(parts: PocketParts) {
  asEntity('fountain', () => addFountainShapes(parts))
}

function addFountainShapes(parts: PocketParts) {
  const basin = [
    { radius: 1.0, height: 0 },
    { radius: 1.0, height: 0.34 },
    { radius: 0.85, height: 0.34 },
    { radius: 0.85, height: 0.18 },
  ]
  lathe(parts.structure, FOUNTAIN_CENTRE, basin, 10, COLORS.basin)
  lathe(
    parts.structure,
    FOUNTAIN_CENTRE,
    [
      { radius: 0.85, height: 0.26 },
      { radius: 0, height: 0.26 },
    ],
    10,
    COLORS.water,
  )
  const column = [
    { radius: 0.3, height: 0.18 },
    { radius: 0.2, height: 0.5 },
    { radius: 0.14, height: 1.1 },
    { radius: 0.34, height: 1.25 },
    { radius: 0.18, height: 1.35 },
  ]
  lathe(parts.structure, FOUNTAIN_CENTRE, column, 8, COLORS.column)
  lathe(
    parts.structure,
    FOUNTAIN_CENTRE,
    [
      { radius: 0.16, height: 1.35 },
      { radius: 0.2, height: 1.6 },
      { radius: 0.12, height: 1.85 },
      { radius: 0, height: 1.95 },
    ],
    8,
    COLORS.statue,
  )
  prism(parts.structure, frameAt([FOUNTAIN_CENTRE[0] + 0.14, FOUNTAIN_CENTRE[1]], 0.035, 0.035), 1.7, 2.25, COLORS.statue, COLORS.statue)
}

function addCafeTable(parts: PocketParts, centre: UnitPoint, umbrellaColor: Color) {
  asEntity('cafeTable', () => {
    lathe(
      parts.structure,
      centre,
      [
        { radius: 0.03, height: 0 },
        { radius: 0.03, height: 1.05 },
      ],
      6,
      COLORS.tablePole,
    )
    lathe(
      parts.structure,
      centre,
      [
        { radius: 0.32, height: 0.52 },
        { radius: 0.32, height: 0.57 },
        { radius: 0, height: 0.57 },
      ],
      8,
      COLORS.tableTop,
    )
    lathe(
      parts.structure,
      centre,
      [
        { radius: 0.7, height: 0.95 },
        { radius: 0.3, height: 1.2 },
        { radius: 0, height: 1.28 },
      ],
      8,
      umbrellaColor,
    )
  })
  addBench(parts.structure, [centre[0] + 0.55, centre[1]], 90)
}

export function addLarmtorget(parts: PocketParts) {
  addSquare(parts.details, frameAt([0, 0.2], 3.6, 3.0), 'cobble')
  addFountain(parts)
  CAFE_TABLES.forEach((table, index) => addCafeTable(parts, table, COLORS.umbrellas[index]))
  addPlanter(parts.structure, [-1.5, 3.2])
  addPlanter(parts.structure, [2.6, -3.1], 90)
  addBench(parts.structure, [-0.2, -3.4], 0)
  addBench(parts.structure, [1.8, 3.4], 180)
  addLampPost(parts.structure, [-2.2, 3.1])
  addLampPost(parts.structure, [1.6, 2.2])
  addLampPost(parts.structure, [-2.6, -1.6])
  addLampPost(parts.structure, [3.6, -2.4])
  BOLLARDS.forEach((point) => addBollard(parts.structure, point))
  addBin(parts.structure, [0.6, -3.4])
  addBin(parts.structure, [1.3, 3])
  addManholeCover(parts.details, [0.9, 1.4])
}
