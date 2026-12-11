import { asEntity } from '../../sceneEntities'
import { SEA_LEVEL_HEIGHT } from '../../furniture'
import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { circleRing } from '../../../buildings/orientedFrame'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addBlossomTree, addPicnicTable, addDiscPad, addFlowerBed, addLampPost, addMeadowGrass, addTrees, frameAt, LAWN_LIFT } from '../../decor'
import { addFlagPole } from '../../furniture'
import type { PocketParts, WaterBodyDefinition } from '../../pocketKit'
import { addPlacedGeometry } from '../../../ground/rocks'
import { lilyPads, reedClump } from '../../../ground/wildPlants'
import { BANDSTAND_BASE_HEIGHT, TERRACE_CENTRE, addBandstandTerrace } from './bandstandTerrace'

export const pondWaterBody: WaterBodyDefinition = {
  points: [
    [11.7, -0.4],
    [11.7, 2.2],
  ],
  radii: [1, 1],
}

const BANDSTAND_CENTRE: UnitPoint = TERRACE_CENTRE
const BANDSTAND_RADIUS = 1.15
const BANDSTAND_FLOOR_HEIGHT = BANDSTAND_BASE_HEIGHT + 0.22
const BANDSTAND_ROOF_HEIGHT = BANDSTAND_BASE_HEIGHT + 1.8
const POST_COUNT = 6
const FLOOR_COLOR = new Color('#d8c9a6')
const POST_COLOR = new Color('#f3efe2')
const ROOF_COLOR = new Color('#6e9a86')
const LAWN_COLOR = new Color('#9ccf6b')
const DUCK_COLOR = new Color('#f6f1e4')
const BEAK_COLOR = new Color('#f0a43a')
const DUCK_POSITIONS: UnitPoint[] = [
  [11.5, 0.5],
  [11.9, 1.2],
  [11.3, 1.5],
]
const LILY_PAD_SPOTS: UnitPoint[] = [
  [11.6, 0.0],
  [11.9, 1.8],
]
const POND_REED_SPOTS: UnitPoint[] = [
  [12.5, 0.6],
  [10.9, 2.4],
]
const POND_PLANT_SEED = 7500
const LILY_PAD_LIFT = 0.012
const REED_SINK = 0.1
const BIG_TREES: UnitPoint[] = [
  [-12.3, -2.2],
  [-12.0, 0.1],
  [-11.0, 6.8],
  [-7.2, 10.2],
  [-1.5, 12.0],
  [4.0, 11.4],
  [-9.4, -2.8],
  [-8.6, -4.0],
  [-6.5, -7.8],
  [8.6, -9.0],
  [9.8, -8.6],
  [10.5, 7.2],
]
const BLOSSOM_TREES: UnitPoint[] = [
  [-8.6, -9.9],
  [-3.4, -12.2],
]
const FLOWER_BEDS: UnitPoint[] = [
  [6.4, -10.6],
  [-4.4, -11.4],
]
const BENCHES: { point: UnitPoint; heading: number }[] = [
  { point: [-7.7, -6.4], heading: 45 },
  { point: [-12.0, -4.6], heading: 90 },
  { point: [1.6, -9.0], heading: 0 },
  { point: [10.4, 1.2], heading: 90 },
  { point: [-5.0, 11.6], heading: 180 },
]
const LAMPS: UnitPoint[] = [
  [-8.9, -8.0],
  [-3.0, -10.9],
  [2.75, -12.75],
  [10.3, -0.8],
  [-11.9, 1.2],
  [-4.5, 11.0],
  [3.0, 11.0],
]

function addBandstand(parts: PocketParts) {
  asEntity('bandstand', () => addBandstandShapes(parts))
}

function addBandstandShapes(parts: PocketParts) {
  lathe(
    parts.structure,
    BANDSTAND_CENTRE,
    [
      { radius: BANDSTAND_RADIUS, height: BANDSTAND_BASE_HEIGHT },
      { radius: BANDSTAND_RADIUS, height: BANDSTAND_FLOOR_HEIGHT },
      { radius: 0, height: BANDSTAND_FLOOR_HEIGHT },
    ],
    8,
    FLOOR_COLOR,
  )
  for (let post = 0; post < POST_COUNT; post++) {
    const angle = (post / POST_COUNT) * Math.PI * 2
    const base: UnitPoint = [
      BANDSTAND_CENTRE[0] + Math.cos(angle) * (BANDSTAND_RADIUS - 0.12),
      BANDSTAND_CENTRE[1] + Math.sin(angle) * (BANDSTAND_RADIUS - 0.12),
    ]
    lathe(
      parts.structure,
      base,
      [
        { radius: 0.05, height: BANDSTAND_FLOOR_HEIGHT },
        { radius: 0.05, height: BANDSTAND_ROOF_HEIGHT + 0.15 },
      ],
      5,
      POST_COLOR,
    )
  }
  lathe(
    parts.structure,
    BANDSTAND_CENTRE,
    [
      { radius: BANDSTAND_RADIUS + 0.25, height: BANDSTAND_ROOF_HEIGHT },
      { radius: BANDSTAND_RADIUS - 0.12, height: BANDSTAND_ROOF_HEIGHT + 0.185 },
      { radius: 0.5, height: BANDSTAND_ROOF_HEIGHT + 0.45 },
      { radius: 0, height: BANDSTAND_ROOF_HEIGHT + 0.85 },
    ],
    8,
    ROOF_COLOR,
  )
  parts.footprints.push(...buildingFootprints(circleRing(BANDSTAND_CENTRE, BANDSTAND_RADIUS, 8, 0)))
}

function addDucks(parts: PocketParts) {
  for (const position of DUCK_POSITIONS) {
    prism(parts.details, frameAt(position, 0.13, 0.08), SEA_LEVEL_HEIGHT - 0.03, SEA_LEVEL_HEIGHT + 0.13, DUCK_COLOR, DUCK_COLOR)
    prism(parts.details, frameAt([position[0] + 0.14, position[1]], 0.06, 0.05), -0.5, -0.36, DUCK_COLOR, DUCK_COLOR)
    prism(parts.details, frameAt([position[0] + 0.23, position[1]], 0.04, 0.03), -0.46, -0.42, BEAK_COLOR, BEAK_COLOR)
  }
}

function addPondPlants(parts: PocketParts) {
  LILY_PAD_SPOTS.forEach((spot, index) =>
    addPlacedGeometry(parts.plants, spot, lilyPads(POND_PLANT_SEED + index), POND_PLANT_SEED + index, SEA_LEVEL_HEIGHT + LILY_PAD_LIFT),
  )
  POND_REED_SPOTS.forEach((spot, index) =>
    addPlacedGeometry(parts.plants, spot, reedClump(POND_PLANT_SEED + 10 + index), POND_PLANT_SEED + 10 + index, SEA_LEVEL_HEIGHT - REED_SINK),
  )
}

export function addStadsparken(parts: PocketParts) {
  addDiscPad(parts.details, [-5.2, -10.9], 1.8, LAWN_LIFT, LAWN_COLOR)
  addBandstandTerrace(parts)
  addBandstand(parts)
  addDucks(parts)
  addPondPlants(parts)
  addTrees(parts, BIG_TREES, 7100)
  BLOSSOM_TREES.forEach((point, index) => addBlossomTree(parts, point, 7300 + index))
  FLOWER_BEDS.forEach((centre, index) => addFlowerBed(parts, frameAt(centre, 0.8, 0.35), 720 + index))
  BENCHES.forEach(({ point, heading }) => addBench(parts.structure, point, heading))
  addPicnicTable(parts.structure, [-5.45, -8.2], 30)
  addFlagPole(parts.structure, [-11.7, -0.8])
  addFlagPole(parts.structure, [-11.7, 1.6])
  LAMPS.forEach((point) => addLampPost(parts.structure, point))
  addMeadowGrass(parts, frameAt([-6, -11.6], 3, 0.8), 50, 7400)
}
