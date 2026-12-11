import { Color } from 'three'
import { addBoulder, addPebble, addPlacedGeometry, GRANITE, PINK_GRANITE } from '../../ground/rocks'
import { lilyPads, reedClump } from '../../ground/wildPlants'
import { SEA_LEVEL_HEIGHT } from '../propShapes'
import type { UnitPoint } from '../../sphericalGeometry'
import { addBench, addDiscPad, addMeadowGrass, addTrees, frameAt, PLAZA_LIFT } from '../decor'
import { addLane } from '../furniture'
import { addHouseRow } from '../houseRows'
import type { PocketKit, PocketParts, WaterBodyDefinition } from '../pocketKit'

const ARENA_ENTRANCE: UnitPoint = [5.5, -0.1]
const ANGO_ENTRANCE: UnitPoint = [-4.5, -3.2]
const CENTRE: UnitPoint = [0, 0]
const LANES: UnitPoint[][] = [
  [ARENA_ENTRANCE, [3, 0.1], CENTRE],
  [ANGO_ENTRANCE, [-2.6, -1.4], CENTRE],
]
const CANAL: WaterBodyDefinition = {
  points: [
    [-2, -5],
    [0, -5.4],
    [2.3, -4.9],
    [4.2, -3.4],
  ],
  radii: [0.7, 0.7, 0.7, 0.7],
}
const BOULDER_CENTRE: UnitPoint = [0.9, 0.9]
const BOULDER_SEED = 8500
const LILY_PAD_SPOTS: UnitPoint[] = [
  [-1, -5.0],
  [1.2, -5.25],
  [3.3, -4.3],
]
const REED_SPOTS: UnitPoint[] = [
  [0.2, -4.85],
  [-1.7, -4.55],
  [-0.4, -5.9],
  [2.4, -5.5],
]
const LILY_PAD_LIFT = 0.012
const REED_SINK = 0.1
const GRAVEL_COLOR = new Color('#cbb98e')
const SMALL_STONE_ANGLES_DEGREES = [0, 30, 60, 90, 120]
const SMALL_STONE_DISTANCE = 0.85
const OAKS: UnitPoint[] = [
  [-5.6, -0.8],
  [-3, 4.9],
  [3.2, -2.4],
  [5.3, 3],
  [-1.2, -3],
  [1.5, 5.6],
  [-5.4, 4.2],
]

function addGlacialBoulder(parts: PocketParts) {
  addBoulder(parts.structure, BOULDER_CENTRE, 0.66, 1.12, BOULDER_SEED, PINK_GRANITE)
  addBoulder(parts.structure, [BOULDER_CENTRE[0] - 0.75, BOULDER_CENTRE[1] - 0.6], 0.3, 0.42, BOULDER_SEED + 1, GRANITE)
  SMALL_STONE_ANGLES_DEGREES.forEach((angleDegrees, index) => {
    const angle = (angleDegrees * Math.PI) / 180
    const stoneCentre: UnitPoint = [BOULDER_CENTRE[0] + Math.cos(angle) * SMALL_STONE_DISTANCE, BOULDER_CENTRE[1] + Math.sin(angle) * SMALL_STONE_DISTANCE]
    addPebble(parts.structure, stoneCentre, 0.15, 0.2, BOULDER_SEED + 2 + index, GRANITE)
  })
}

function addCanalPlants(parts: PocketParts) {
  LILY_PAD_SPOTS.forEach((spot, index) =>
    addPlacedGeometry(parts.plants, spot, lilyPads(BOULDER_SEED + 20 + index), BOULDER_SEED + 20 + index, SEA_LEVEL_HEIGHT + LILY_PAD_LIFT),
  )
  REED_SPOTS.forEach((spot, index) =>
    addPlacedGeometry(parts.plants, spot, reedClump(BOULDER_SEED + 30 + index), BOULDER_SEED + 30 + index, SEA_LEVEL_HEIGHT - REED_SINK),
  )
}

function addFarmstead(parts: PocketParts) {
  addHouseRow(parts, { start: [-3.9, 0.4], headingDegrees: 90, widths: [1.8, 1.4], depth: 1.2, levels: [2, 1], palette: 'falu' })
  addHouseRow(parts, { start: [2, 3], headingDegrees: 0, widths: [2.6], depth: 1.2, levels: [1], palette: 'falu' })
}

function build(parts: PocketParts) {
  LANES.forEach((points) => addLane(parts.details, points, 0.7, 'gravel'))
  addDiscPad(parts.details, CENTRE, 1.6, PLAZA_LIFT, GRAVEL_COLOR)
  addGlacialBoulder(parts)
  addCanalPlants(parts)
  addFarmstead(parts)
  addTrees(parts, OAKS, 8400)
  addBench(parts.structure, [-1.5, 1.2], 90)
  addMeadowGrass(parts, frameAt([-3, -3.6], 1.2, 0.6), 30, 8410)
}

export const stenso: PocketKit = {
  build,
  flatRadius: 6.5,
  waterBodies: [CANAL],
  places: {},
  walkRoutes: LANES,
}
