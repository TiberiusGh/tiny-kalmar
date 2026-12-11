import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addDiscPad, addFlowerBed, addLampPost, addMeadowGrass, addTrees, frameAt, PLAZA_LIFT } from '../../decor'
import { addBin, addBollard, addLane, addManholeCover, addSquare } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const GULL_POSTS: UnitPoint[] = [
  [-2.6, -7.6],
  [0.6, -7.6],
  [-4.8, -7.4],
  [3, -7.6],
]
const LAMP_SPOTS: UnitPoint[] = [
  [-5.4, 0.6],
  [-3, 0.4],
  [1.2, 3.8],
  [-2.4, -6.4],
  [0.9, -6.4],
  [3.8, -0.2],
]
const BENCHES: { point: UnitPoint; heading: number }[] = [
  { point: [-4.45, -6.55], heading: 90 },
  { point: [2.2, -6.6], heading: 90 },
  { point: [-4.8, 0.2], heading: 0 },
]
const POST_COLOR = new Color('#6b4f3a')
const GULL_COLOR = new Color('#fdfdfb')
const PLAZA_COLOR = new Color('#e3d6b8')
const TREE_SPOTS: UnitPoint[] = [
  [2.9, 9.6],
  [-6.6, 8.6],
  [9.6, -3.4],
  [5.4, -9],
]

const QUAY_BOLLARDS: UnitPoint[] = [
  [-2.2, -7.5],
  [1.1, -8.0],
  [3.8, -8.1],
]
const BINS: UnitPoint[] = [
  [-4.1, -5.75],
  [2.6, -6.2],
  [-4.2, 0.5],
]

function addGull(parts: PocketParts, point: UnitPoint) {
  asEntity('gullPost', () => {
    prism(parts.structure, frameAt(point, 0.05, 0.05), 0, 0.75, POST_COLOR, POST_COLOR)
    prism(parts.structure, frameAt(point, 0.12, 0.06, 20), 0.75, 0.9, GULL_COLOR, GULL_COLOR)
  })
}

function addPaving(parts: PocketParts) {
  addDiscPad(parts.details, [0, 1.6], 2.4, PLAZA_LIFT, PLAZA_COLOR)
  addLane(
    parts.details,
    [
      [0, 9.3],
      [0, 4.5],
      [0, 1.6],
    ],
    0.9,
    'cobble',
  )
  addLane(
    parts.details,
    [
      [9, 2.4],
      [6.4, 0.9],
      [3, 0.8],
      [0, 1.6],
    ],
    0.8,
    'cobble',
  )
  addLane(
    parts.details,
    [
      [-8.8, 3.1],
      [-6, 1.8],
      [-3.5, 1.7],
      [0, 1.6],
    ],
    1,
    'flagstone',
  )
  addLane(
    parts.details,
    [
      [-6.7, -6.6],
      [-4, -4.2],
      [-1.5, -1.5],
      [0, 0.4],
    ],
    0.8,
    'cobble',
  )
  addLane(
    parts.details,
    [
      [6.2, -7],
      [3.6, -4],
      [1.5, -1.5],
      [0, 0.4],
    ],
    0.8,
    'cobble',
  )
  addLane(
    parts.details,
    [
      [-1.2, -7.6],
      [-1.2, -4.5],
      [-1.5, -1.5],
    ],
    0.8,
    'cobble',
  )
  addSquare(parts.details, frameAt([-0.4, -7], 2.6, 0.5), 'cobble')
}

export function addPromenade(parts: PocketParts) {
  addPaving(parts)
  for (const point of GULL_POSTS) addGull(parts, point)
  for (const point of LAMP_SPOTS) addLampPost(parts.structure, point)
  for (const bench of BENCHES) addBench(parts.structure, bench.point, bench.heading)
  QUAY_BOLLARDS.forEach((point) => addBollard(parts.structure, point))
  BINS.forEach((point) => addBin(parts.structure, point))
  addManholeCover(parts.details, [1.4, 3.4])
  addFlowerBed(parts, frameAt([2, 5.4], 0.5, 0.3), 77)
  addFlowerBed(parts, frameAt([-1, 7.4], 0.6, 0.3), 78)
  addTrees(parts, TREE_SPOTS, 4100)
  addMeadowGrass(parts, frameAt([6.5, 6], 2, 2), 40, 4200)
}
