import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { circleRing } from '../../../buildings/orientedFrame'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addBlossomTree, addDiscPad, addFlowerBed, addHedge, addLampPost, addMeadowGrass, addTrees, frameAt, LAWN_LIFT, PLAZA_LIFT } from '../../decor'
import { addFlagPole, addSignpost } from '../../furniture'
import type { PocketParts, WaterBodyDefinition } from '../../pocketKit'

export const pondWaterBody: WaterBodyDefinition = { points: [[11.1, 0.4], [11.1, 3.4]], radii: [1.8, 1.8] }

const BANDSTAND_CENTRE: UnitPoint = [-0.5, -11.7]
const BANDSTAND_RADIUS = 1.15
const BANDSTAND_FLOOR_HEIGHT = 0.22
const BANDSTAND_ROOF_HEIGHT = 1.8
const POST_COUNT = 6
const FLOOR_COLOR = new Color('#d8c9a6')
const POST_COLOR = new Color('#f3efe2')
const ROOF_COLOR = new Color('#6e9a86')
const LAWN_COLOR = new Color('#9ccf6b')
const DUCK_COLOR = new Color('#f6f1e4')
const BEAK_COLOR = new Color('#f0a43a')
const DUCK_POSITIONS: UnitPoint[] = [[11.2, 1.2], [11.6, 2.2], [10.9, 2.9]]
const BIG_TREES: UnitPoint[] = [[-12.2, 3.2], [-12.0, -2.4], [-11.6, 7.0], [-9.6, 9.6], [-3.2, 12.2], [3.8, 11.8], [9.2, 9.0], [12.0, -1.8], [10.6, 5.6], [-9.2, -10.4], [-10.6, -8.2], [5.6, -11.4], [8.8, -10.6], [-3.4, -11.8]]
const FLOWER_BEDS: UnitPoint[] = [[-8.3, -11.4], [-4.2, -11.4], [2.6, -11.3], [9.6, -3.2]]
const BENCHES: { point: UnitPoint; heading: number }[] = [
  { point: [-9.2, -9.0], heading: 45 },
  { point: [-11.7, -3.8], heading: 90 },
  { point: [1.6, -11.4], heading: 0 },
  { point: [9.4, 3.4], heading: 90 },
  { point: [-2.8, 11.2], heading: 180 },
]
const HEDGES: { centre: UnitPoint; halfLength: number; heading: number }[] = [
  { centre: [-11.9, -6.2], halfLength: 1.4, heading: 90 },
  { centre: [-8.0, -12.2], halfLength: 1.2, heading: 0 },
  { centre: [4.6, -11.6], halfLength: 1.2, heading: 0 },
  { centre: [12.0, -5.0], halfLength: 0.9, heading: 90 },
  { centre: [-6.4, 11.4], halfLength: 1.2, heading: 20 },
]
const LAMPS: UnitPoint[] = [[-11.2, -4.6], [-8.8, -10.9], [-4.6, -10.9], [-1.0, -10.9], [3.2, -10.7], [-5.6, 10.3], [-1.8, 10.9], [9.2, -1.0]]

function addBandstand(parts: PocketParts) {
  addDiscPad(parts.details, BANDSTAND_CENTRE, BANDSTAND_RADIUS + 0.7, PLAZA_LIFT, FLOOR_COLOR)
  lathe(parts.structure, BANDSTAND_CENTRE, [{ radius: BANDSTAND_RADIUS, height: -0.1 }, { radius: BANDSTAND_RADIUS, height: BANDSTAND_FLOOR_HEIGHT }, { radius: 0, height: BANDSTAND_FLOOR_HEIGHT }], 8, FLOOR_COLOR)
  for (let post = 0; post < POST_COUNT; post++) {
    const angle = (post / POST_COUNT) * Math.PI * 2
    const base: UnitPoint = [BANDSTAND_CENTRE[0] + Math.cos(angle) * (BANDSTAND_RADIUS - 0.12), BANDSTAND_CENTRE[1] + Math.sin(angle) * (BANDSTAND_RADIUS - 0.12)]
    lathe(parts.structure, base, [{ radius: 0.05, height: BANDSTAND_FLOOR_HEIGHT }, { radius: 0.05, height: BANDSTAND_ROOF_HEIGHT }], 5, POST_COLOR)
  }
  lathe(parts.structure, BANDSTAND_CENTRE, [{ radius: BANDSTAND_RADIUS + 0.25, height: BANDSTAND_ROOF_HEIGHT }, { radius: 0.5, height: BANDSTAND_ROOF_HEIGHT + 0.45 }, { radius: 0, height: BANDSTAND_ROOF_HEIGHT + 0.85 }], 8, ROOF_COLOR)
  parts.footprints.push(...buildingFootprints(circleRing(BANDSTAND_CENTRE, BANDSTAND_RADIUS, 8, 0)))
}

function addDucks(parts: PocketParts) {
  for (const position of DUCK_POSITIONS) {
    prism(parts.details, frameAt(position, 0.13, 0.08), -0.63, -0.47, DUCK_COLOR, DUCK_COLOR)
    prism(parts.details, frameAt([position[0] + 0.14, position[1]], 0.06, 0.05), -0.5, -0.36, DUCK_COLOR, DUCK_COLOR)
    prism(parts.details, frameAt([position[0] + 0.23, position[1]], 0.04, 0.03), -0.46, -0.42, BEAK_COLOR, BEAK_COLOR)
  }
}

export function addStadsparken(parts: PocketParts) {
  addDiscPad(parts.details, [-6, -11.2], 2.5, LAWN_LIFT, LAWN_COLOR)
  addBandstand(parts)
  addDucks(parts)
  addTrees(parts, BIG_TREES, 7100)
  addBlossomTree(parts, [-7.9, -12.0], 7300)
  addBlossomTree(parts, [-12.1, 0.6], 7301)
  FLOWER_BEDS.forEach((centre, index) => addFlowerBed(parts, frameAt(centre, 0.8, 0.35), 720 + index))
  BENCHES.forEach(({ point, heading }) => addBench(parts.structure, point, heading))
  addSignpost(parts.structure, [-9.3, 2.0], 0)
  addFlagPole(parts.structure, [-11.2, -0.8])
  addFlagPole(parts.structure, [-11.2, 1.8])
  HEDGES.forEach(({ centre, halfLength, heading }) => addHedge(parts.structure, frameAt(centre, halfLength, 0.25, heading)))
  LAMPS.forEach((point) => addLampPost(parts.structure, point))
  addMeadowGrass(parts, frameAt([-5, -11.4], 5, 1.2), 70, 7400)
  addMeadowGrass(parts, frameAt([-11.5, 2], 1.2, 5), 50, 7401)
}
