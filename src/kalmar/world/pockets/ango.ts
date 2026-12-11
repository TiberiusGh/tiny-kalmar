import { Color } from 'three'
import { buildingFootprints } from '../../buildings/footprints'
import { addHouse } from '../../buildings/houses'
import { rectangleRing } from '../../buildings/orientedFrame'
import { PLINTH_DARKNESS, type BuildingStyle } from '../../buildings/palette'
import { levelsToHeight } from '../../projection'
import type { UnitPoint } from '../../sphericalGeometry'
import { addBench, addBlossomTree, addFlowerBed, addMeadowGrass, addTrees, frameAt } from '../decor'
import { addBin, addBoat, addFence, addJetty, addLane, addPoleWithLamp, addPowerLine } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'

const LANE_HALF_WIDTH = 0.7
const HOUSE_HALF_LENGTH = 1.1
const HOUSE_HALF_WIDTH = 0.8

const PAINTS = {
  white: new Color('#f0ece0'),
  yellow: new Color('#e3c46e'),
  red: new Color('#8e2f22'),
}
const ROOF_RED = new Color('#8a3a2c')
const ROOF_BLACK = new Color('#3a3a3e')

interface WoodenHouse {
  centre: UnitPoint
  headingDegrees: number
  streetFacing: UnitPoint
  paint: Color
  roof: Color
  levels: number
}

const HOUSES: WoodenHouse[] = [
  { centre: [-4.4, 2.2], headingDegrees: 0, streetFacing: [1, 0], paint: PAINTS.yellow, roof: ROOF_RED, levels: 2 },
  { centre: [-0.2, 4.7], headingDegrees: 90, streetFacing: [0, -1], paint: PAINTS.white, roof: ROOF_BLACK, levels: 2 },
  { centre: [2.7, 5], headingDegrees: 0, streetFacing: [-1, 0], paint: PAINTS.red, roof: ROOF_BLACK, levels: 2 },
  { centre: [4.1, 2.5], headingDegrees: 90, streetFacing: [0, -1], paint: PAINTS.yellow, roof: ROOF_RED, levels: 2 },
  { centre: [4.3, -3.2], headingDegrees: 0, streetFacing: [-1, 0], paint: PAINTS.white, roof: ROOF_RED, levels: 2 },
  { centre: [-1.4, -4.4], headingDegrees: 90, streetFacing: [0, 1], paint: PAINTS.red, roof: ROOF_BLACK, levels: 1 },
  { centre: [-4.3, -2.2], headingDegrees: 0, streetFacing: [1, 0], paint: PAINTS.red, roof: ROOF_BLACK, levels: 1 },
]

const LANES: UnitPoint[][] = [
  [
    [-2.8, 5.7],
    [-1.6, 3],
    [0, 0],
  ],
  [
    [6.4, -0.3],
    [3, -0.2],
    [0, 0],
  ],
  [
    [1.5, -6.2],
    [1, -3],
    [0, 0],
  ],
]

const FENCED_GARDENS: UnitPoint[][] = [
  [
    [-5.6, 3.4],
    [-3.2, 3.4],
  ],
  [
    [-5.1, 0.9],
    [-3.2, 0.9],
  ],
  [
    [3, -4.6],
    [5.6, -4.6],
  ],
  [
    [5.2, 3.7],
    [5.2, 1.4],
  ],
]

const WATER_EDGE_JETTY: [UnitPoint, UnitPoint] = [
  [-4.2, 0],
  [-5.9, 0],
]

const UTILITY_POLES: UnitPoint[] = [
  [-1.5, 5.1],
  [-0.3, 2.6],
  [0.9, 0.9],
]
const LAMP_POLES: { point: UnitPoint; heading: number }[] = [
  { point: [-3, -0.9], heading: 180 },
  { point: [4.4, 0.6], heading: 0 },
]

function woodenStyle(house: WoodenHouse): BuildingStyle {
  return {
    facade: house.paint,
    plinth: house.paint.clone().multiplyScalar(PLINTH_DARKNESS),
    roof: house.roof,
    wallHeight: levelsToHeight(house.levels),
    seed: house.levels * 11,
    cladding: 'timber',
  }
}

function addWoodenHouse(parts: PocketParts, house: WoodenHouse) {
  const outline = rectangleRing(frameAt(house.centre, HOUSE_HALF_LENGTH, HOUSE_HALF_WIDTH, house.headingDegrees))
  addHouse(parts.structure, parts.details, outline, woodenStyle(house), {
    hasChimney: true,
    hasDoor: true,
    roofShape: 'gable',
    streetFacing: house.streetFacing,
  })
  parts.footprints.push(...buildingFootprints(outline))
}

function addGardens(parts: PocketParts) {
  FENCED_GARDENS.forEach((fence) => addFence(parts.structure, fence, 'picket'))
  addFlowerBed(parts, frameAt([-3.6, 3.8], 0.8, 0.3), 6101)
  addFlowerBed(parts, frameAt([5.2, -5.4], 0.8, 0.3), 6102)
  addBlossomTree(parts, [-3.6, 4.4], 6103)
}

function addHarbourSide(parts: PocketParts) {
  addJetty(parts.structure, ...WATER_EDGE_JETTY, 0.4)
  addBoat(parts.structure, [-6.25, 0], 90, 1.2)
}

function addStreetFurniture(parts: PocketParts) {
  addPowerLine(parts.structure, UTILITY_POLES)
  LAMP_POLES.forEach((pole) => addPoleWithLamp(parts.structure, pole.point, pole.heading))
  addBin(parts.structure, [0.4, 1.4])
}

function addVillageGreen(parts: PocketParts) {
  addBench(parts.structure, [-1.7, 0.7], 90)
  addTrees(
    parts,
    [
      [1.5, 2],
      [6.2, 1.2],
    ],
    6200,
  )
  addMeadowGrass(parts, frameAt([2.2, -1.8], 0.8, 0.8), 30, 6201)
}

function build(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'gravel'))
  HOUSES.forEach((house) => addWoodenHouse(parts, house))
  addGardens(parts)
  addHarbourSide(parts)
  addVillageGreen(parts)
  addStreetFurniture(parts)
}

const WATER_BODIES = [
  {
    points: [
      [-6.4, 0.6],
      [-6.4, -0.6],
    ] as UnitPoint[],
    radii: [1, 1],
  },
]

export const ango: PocketKit = {
  build,
  flatRadius: 7.5,
  waterBodies: WATER_BODIES,
  places: {},
  walkRoutes: LANES,
}
