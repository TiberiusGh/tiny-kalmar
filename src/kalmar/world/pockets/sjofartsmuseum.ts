import { Color } from 'three'
import { buildingFootprints } from '../../buildings/footprints'
import { addHouse } from '../../buildings/houses'
import { rectangleRing } from '../../buildings/orientedFrame'
import { hippedRoof, prism } from '../../buildings/primitives'
import { levelsToHeight } from '../../projection'
import type { UnitPoint } from '../../sphericalGeometry'
import { addBench, addFlowerBed, addHedge, addTrees, frameAt } from '../decor'
import { addBoat, addFlagPole, addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'

const VILLA_CENTRE: UnitPoint = [0.4, 3]
const VILLA_HALF_LENGTH = 1.4
const VILLA_HALF_WIDTH = 1.25
const PORCH_CENTRE: UnitPoint = [0.4, 1.2]
const PORCH_FLOOR_HEIGHT = 0.15
const PORCH_ROOF_HEIGHT = 1.2
const LANE_HALF_WIDTH = 0.7

const COLORS = {
  cream: new Color('#ebddb0'),
  creamPlinth: new Color('#bfb48d'),
  roof: new Color('#8e4a3a'),
  fretwork: new Color('#f6f1e2'),
  porchFloor: new Color('#b9a784'),
  anchorIron: new Color('#2f353b'),
  hullPaint: new Color('#2f5f9e'),
  cannon: new Color('#3a3f45'),
  cannonWood: new Color('#7a5a3c'),
}

const LANES: UnitPoint[][] = [
  [[4.2, 2.9], [3.4, 1.2], [1.8, -0.4], [0, 0]],
  [[-5, 0.8], [-3, 0.6], [0, 0]],
  [[-1, -5], [-0.8, -2.5], [0, 0]],
  [[0, 0], [0.4, 0.8]],
]

const ANCHOR_BASES: UnitPoint[] = [[-1.8, 2.4], [3.2, -2.6]]

function addVilla(parts: PocketParts) {
  const outline = rectangleRing(frameAt(VILLA_CENTRE, VILLA_HALF_LENGTH, VILLA_HALF_WIDTH, 90))
  const style = { facade: COLORS.cream, plinth: COLORS.creamPlinth, roof: COLORS.roof, wallHeight: levelsToHeight(2), seed: 8 }
  addHouse(parts.structure, parts.details, outline, style, { hasChimney: true, hasDoor: false, roofShape: 'gable', streetFacing: [0, -1] })
  parts.footprints.push(...buildingFootprints(outline))
}

function addPorch(parts: PocketParts) {
  prism(parts.structure, frameAt(PORCH_CENTRE, 0.8, 0.5), -0.1, PORCH_FLOOR_HEIGHT, COLORS.porchFloor, COLORS.porchFloor)
  hippedRoof(parts.structure, frameAt(PORCH_CENTRE, 0.8, 0.5), PORCH_ROOF_HEIGHT, 0.35, 0.05, COLORS.roof)
  for (const east of [-0.74, 0.74]) {
    for (const north of [-0.44, 0.44]) {
      prism(parts.structure, frameAt([PORCH_CENTRE[0] + east, PORCH_CENTRE[1] + north], 0.05, 0.05), PORCH_FLOOR_HEIGHT, PORCH_ROOF_HEIGHT, COLORS.fretwork, COLORS.fretwork)
    }
  }
}

function addAnchor(parts: PocketParts, base: UnitPoint) {
  prism(parts.structure, frameAt(base, 0.04, 0.04), 0, 1.1, COLORS.anchorIron, COLORS.anchorIron)
  for (const side of [-1, 1]) {
    prism(parts.structure, frameAt([base[0] + side * 0.18, base[1]], 0.18, 0.04), 0.95, 1.02, COLORS.anchorIron, COLORS.anchorIron)
    prism(parts.structure, frameAt([base[0] + side * 0.22, base[1]], 0.22, 0.04), 0.04, 0.1, COLORS.anchorIron, COLORS.anchorIron)
    prism(parts.structure, frameAt([base[0] + side * 0.4, base[1]], 0.04, 0.04), 0.04, 0.4, COLORS.anchorIron, COLORS.anchorIron)
  }
}

function addCannon(parts: PocketParts, centre: UnitPoint) {
  prism(parts.structure, frameAt(centre, 0.4, 0.2), 0, 0.2, COLORS.cannonWood, COLORS.cannonWood)
  prism(parts.structure, frameAt([centre[0] + 0.1, centre[1]], 0.45, 0.1), 0.2, 0.42, COLORS.cannon, COLORS.cannon)
}

function addGarden(parts: PocketParts) {
  ANCHOR_BASES.forEach((base) => addAnchor(parts, base))
  addCannon(parts, [-3.2, -1.6])
  addBoat(parts.structure, [-3.2, 2.6], 90, 1.6, COLORS.hullPaint)
  addFlagPole(parts.structure, [-2.3, 4.6])
  addFlowerBed(parts, frameAt([-0.6, 1.3], 0.5, 0.25), 7101)
  addFlowerBed(parts, frameAt([1.5, 1.3], 0.5, 0.25), 7102)
  addBench(parts.structure, [-1.6, 0.9], 90)
}

function addBoundary(parts: PocketParts) {
  addHedge(parts.structure, frameAt([-1.6, 5.1], 1, 0.2))
  addHedge(parts.structure, frameAt([2.4, -4], 1, 0.2))
  addHedge(parts.structure, frameAt([-3.9, -3], 0.2, 1))
  addTrees(parts, [[-4.5, 4], [2.6, 5.1], [4.4, -1], [-2.4, -4.2]], 7200)
}

function build(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'gravel'))
  addVilla(parts)
  addPorch(parts)
  addGarden(parts)
  addBoundary(parts)
}

export const sjofartsmuseum: PocketKit = { build, flatRadius: 6, waterBodies: [], places: {}, walkRoutes: LANES }
