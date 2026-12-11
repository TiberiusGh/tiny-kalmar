import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { addHouse } from '../../../buildings/houses'
import type { BuildingStyle } from '../../../buildings/palette'
import { levelsToHeight } from '../../../projection'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBlossomTree, addFlowerBed, addLampPost, addTree, frameAt } from '../../decor'
import { addBin, addFence, addManholeCover, addPoleWithLamp, addPowerLine } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

interface WoodenBuilding {
  corners: UnitPoint[]
  streetFacing: UnitPoint
  facade: string
  roof: string
  levels: number
}

const WOODEN_BUILDINGS: WoodenBuilding[] = [
  {
    corners: [
      [4.2, 0.2],
      [6, 0.2],
      [6, 1.6],
      [4.2, 1.6],
    ],
    streetFacing: [0, -1],
    facade: '#f1ebdc',
    roof: '#4a3f3b',
    levels: 2,
  },
  {
    corners: [
      [-4.2, 3],
      [-3.4, 3],
      [-3.4, 3.7],
      [-4.2, 3.7],
    ],
    streetFacing: [1, 0],
    facade: '#8e2f22',
    roof: '#3f4247',
    levels: 1,
  },
  {
    corners: [
      [2.8, -5.5],
      [3.5, -5.5],
      [3.5, -6.1],
      [2.8, -6.1],
    ],
    streetFacing: [0, 1],
    facade: '#a23a2a',
    roof: '#3f4247',
    levels: 1,
  },
]

const FENCES: UnitPoint[][] = [
  [
    [-1, 2.2],
    [-1, 5],
  ],
  [
    [1.8, 1],
    [1.8, 5.4],
  ],
  [
    [-5.6, -0.3],
    [-2.6, -0.3],
  ],
  [
    [-0.8, -3.6],
    [-3.8, -3.6],
  ],
  [
    [5.2, -3.5],
    [2.2, -3.5],
  ],
  [
    [4.2, 0],
    [6, 0],
  ],
]

const TREES: UnitPoint[] = [
  [4.8, 3.9],
  [-5, 5],
  [-6, -1.2],
  [0.4, -5.2],
]
const BLOSSOM_TREES: UnitPoint[] = [
  [6.1, -0.9],
  [-4.6, 2.6],
]
const FLOWER_BEDS: UnitPoint[] = [
  [-2.4, 5.9],
  [1.4, -4.6],
  [-6, 2.2],
  [3, 6.2],
]
const LAMP_POSTS: UnitPoint[] = [
  [1.4, 0.9],
  [-0.9, 0.9],
  [-2.0, -0.4],
]

const LAMP_POLES: { point: UnitPoint; heading: number }[] = [
  { point: [-0.9, -1.9], heading: 0 },
  { point: [2, 0.2], heading: 180 },
]
const UTILITY_POLES: UnitPoint[] = [
  [-0.9, 6.2],
  [1.5, 2.6],
  [1.5, 0.5],
]

function woodenStyle(building: WoodenBuilding): BuildingStyle {
  const facade = new Color(building.facade)
  return {
    facade,
    plinth: new Color('#d9d2c0'),
    roof: new Color(building.roof),
    wallHeight: levelsToHeight(building.levels),
    seed: building.levels * 13,
    cladding: 'timber',
  }
}

function addWoodenBuilding(parts: PocketParts, building: WoodenBuilding) {
  addHouse(parts.structure, parts.details, building.corners, woodenStyle(building), {
    hasChimney: false,
    hasDoor: true,
    roofShape: 'gable',
    streetFacing: building.streetFacing,
  })
  parts.footprints.push(...buildingFootprints(building.corners))
}

export function addGardens(parts: PocketParts) {
  WOODEN_BUILDINGS.forEach((building) => addWoodenBuilding(parts, building))
  FENCES.forEach((points) => addFence(parts.structure, points, 'picket'))
  TREES.forEach((point, index) => addTree(parts, point, 5300 + index * 7))
  BLOSSOM_TREES.forEach((point, index) => addBlossomTree(parts, point, 5400 + index * 7))
  FLOWER_BEDS.forEach((point, index) => addFlowerBed(parts, frameAt(point, 0.5, 0.3), 5500 + index))
  LAMP_POSTS.forEach((point) => addLampPost(parts.structure, point))
  LAMP_POLES.forEach((pole) => addPoleWithLamp(parts.structure, pole.point, pole.heading))
  addPowerLine(parts.structure, UTILITY_POLES)
  addBin(parts.structure, [1.5, 1.4])
  addManholeCover(parts.details, [0.2, -0.6])
}
