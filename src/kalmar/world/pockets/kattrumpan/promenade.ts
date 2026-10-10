import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addDiscPad, addFlowerBed, addLampPost, addMeadowGrass, addTrees, frameAt, PLAZA_LIFT } from '../../decor'
import { addLane, addSquare } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const GULL_POSTS: UnitPoint[] = [[-8.9, 0.7], [-7.9, 0.7], [-1.9, -0.9], [-4.9, -7.2], [-4.0, -7.2]]
const LAMP_SPOTS: UnitPoint[] = [[-8.6, 1.5], [-4.0, 0.9], [0.9, 0.9], [-2.5, -0.6], [3.2, 0.6]]
const BENCHES: { point: UnitPoint; heading: number }[] = [
  { point: [-7.2, 1.1], heading: -90 },
  { point: [-1.8, 0.9], heading: -90 },
  { point: [-6.3, -7.2], heading: 90 },
]
const POST_COLOR = new Color('#6b4f3a')
const GULL_COLOR = new Color('#fdfdfb')
const PLAZA_COLOR = new Color('#e3d6b8')
const TREE_SPOTS: UnitPoint[] = [[8.2, 5], [-8.2, 6.4], [8.5, -5], [0.8, -8.4]]

function addGull(parts: PocketParts, point: UnitPoint) {
  prism(parts.structure, frameAt(point, 0.05, 0.05), 0, 0.75, POST_COLOR, POST_COLOR)
  prism(parts.structure, frameAt(point, 0.12, 0.06, 20), 0.75, 0.9, GULL_COLOR, GULL_COLOR)
}

function addPaving(parts: PocketParts) {
  addDiscPad(parts.details, [0, 1.6], 2.4, PLAZA_LIFT, PLAZA_COLOR)
  addLane(parts.details, [[0, 7.6], [0, 4.5], [0, 1.6]], 0.9, 'cobble')
  addLane(parts.details, [[5.1, -5.7], [3.4, -3.4], [1.8, -0.6], [0.4, 1.2]], 0.8, 'cobble')
  addLane(parts.details, [[-9.2, 1.7], [-4.4, 1.7], [0, 1.6]], 1, 'flagstone')
  addLane(parts.details, [[-3.5, 1.7], [-3.5, 3.4]], 0.8, 'flagstone')
  addLane(parts.details, [[0.6, 2.4], [5.5, 2.4]], 0.9, 'cobble')
  addSquare(parts.details, frameAt([-1, -7.4], 3.2, 0.8), 'cobble')
}

export function addPromenade(parts: PocketParts) {
  addPaving(parts)
  for (const point of GULL_POSTS) addGull(parts, point)
  for (const point of LAMP_SPOTS) addLampPost(parts.structure, point)
  for (const bench of BENCHES) addBench(parts.structure, bench.point, bench.heading)
  addFlowerBed(parts, frameAt([2.2, 5.2], 0.7, 0.3), 77)
  addFlowerBed(parts, frameAt([-1.6, 8.3], 0.6, 0.3), 78)
  addTrees(parts, TREE_SPOTS, 4100)
  addMeadowGrass(parts, frameAt([6.5, 6], 2, 2), 40, 4200)
}
