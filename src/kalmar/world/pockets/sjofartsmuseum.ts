import { asEntity } from '../sceneEntities'
import { Color } from 'three'
import { buildingFootprints } from '../../buildings/footprints'
import { addWindowRow } from '../../buildings/facade'
import { rectangleRing } from '../../buildings/orientedFrame'
import { hippedRoof, prism } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { addBench, addFlowerBed, addHedge, addTrees, frameAt } from '../decor'
import { addBoatOnLand, addFence, addFlagPole, addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'

const VILLA_CENTRE: UnitPoint = [0.4, 3]
const VILLA_HALF_LENGTH = 1.4
const VILLA_HALF_WIDTH = 1.25
const PORCH_CENTRE: UnitPoint = [0.4, 1.2]
const PORCH_FLOOR_HEIGHT = 0.15
const PORCH_ROOF_HEIGHT = 1.2
const LANE_HALF_WIDTH = 0.7
const WALL_HEIGHT = 1.9
const EAVE_RISE = 0.5

const COLORS = {
  plaster: new Color('#9a9484'),
  rustication: new Color('#aaa595'),
  cornice: new Color('#b9b3a3'),
  windowFrame: new Color('#4a3a30'),
  fence: new Color('#b8b1a0'),
  roof: new Color('#b8573c'),
  fretwork: new Color('#f6f1e2'),
  porchFloor: new Color('#b9a784'),
  anchorIron: new Color('#2f353b'),
  cannon: new Color('#3a3f45'),
  cannonWood: new Color('#7a5a3c'),
}

const LANES: UnitPoint[][] = [
  [
    [4.2, 2.9],
    [3.4, 1.2],
    [1.8, -0.4],
    [0, 0],
  ],
  [
    [-5, 0.8],
    [-3, 0.6],
    [0, 0],
  ],
  [
    [-1, -5],
    [-0.8, -2.5],
    [0, 0],
  ],
]

const ANCHOR_BASES: UnitPoint[] = [
  [-1.8, 2.4],
  [3.2, -2.6],
]

function addVilla(parts: PocketParts) {
  const frame = frameAt(VILLA_CENTRE, VILLA_HALF_LENGTH, VILLA_HALF_WIDTH, 90)
  const ring = rectangleRing(frame)
  prism(parts.structure, frame, -0.2, WALL_HEIGHT, COLORS.plaster, COLORS.plaster)
  prism(parts.structure, frameAt(VILLA_CENTRE, VILLA_HALF_LENGTH + 0.05, VILLA_HALF_WIDTH + 0.05, 90), -0.2, 0.9, COLORS.rustication, COLORS.rustication)
  for (const bandHeight of [0.3, 0.6])
    prism(
      parts.details,
      frameAt(VILLA_CENTRE, VILLA_HALF_LENGTH + 0.07, VILLA_HALF_WIDTH + 0.07, 90),
      bandHeight,
      bandHeight + 0.04,
      COLORS.plaster,
      COLORS.plaster,
    )
  prism(
    parts.structure,
    frameAt(VILLA_CENTRE, VILLA_HALF_LENGTH + 0.15, VILLA_HALF_WIDTH + 0.15, 90),
    WALL_HEIGHT - 0.15,
    WALL_HEIGHT,
    COLORS.cornice,
    COLORS.cornice,
  )
  hippedRoof(parts.structure, frame, WALL_HEIGHT, EAVE_RISE, 0.2, COLORS.roof)
  addVillaWindows(parts, ring)
  addChimneys(parts)
  addCornerBalcony(parts)
  parts.footprints.push(...buildingFootprints(ring))
}

function addVillaWindows(parts: PocketParts, ring: UnitPoint[]) {
  const [southWest, southEast, northEast, northWest] = ring
  const lowerWindows = { bottomHeight: 0.3, width: 0.3, height: 0.4, spacing: 0.8 }
  const upperWindows = { bottomHeight: 1.15, width: 0.28, height: 0.55, spacing: 0.8 }
  for (const [start, end] of [
    [southWest, southEast],
    [southEast, northEast],
    [northEast, northWest],
    [northWest, southWest],
  ]) {
    addWindowRow(parts.details, start, end, lowerWindows)
    addWindowRow(parts.details, start, end, upperWindows)
  }
}

function addChimneys(parts: PocketParts) {
  for (const north of [-0.5, 0.5])
    prism(
      parts.structure,
      frameAt([VILLA_CENTRE[0] + 0.5, VILLA_CENTRE[1] + north], 0.12, 0.12),
      WALL_HEIGHT,
      WALL_HEIGHT + 1,
      COLORS.rustication,
      COLORS.cornice,
    )
}

function addCornerBalcony(parts: PocketParts) {
  const slabCentre: UnitPoint = [VILLA_CENTRE[0] + VILLA_HALF_WIDTH + 0.25, VILLA_CENTRE[1] - 0.8]
  prism(parts.structure, frameAt(slabCentre, 0.3, 0.6), 0.85, 0.95, COLORS.cornice, COLORS.cornice)
  prism(parts.structure, frameAt([slabCentre[0] + 0.28, slabCentre[1]], 0.02, 0.6), 0.95, 1.3, COLORS.fretwork, COLORS.fretwork)
}

function addPlankFence(parts: PocketParts) {
  addFence(
    parts.structure,
    [
      [-3.2, -3.4],
      [-1.7, -3.4],
    ],
    'wood',
  )
}

function addPorch(parts: PocketParts) {
  prism(parts.structure, frameAt(PORCH_CENTRE, 0.8, 0.5), -0.1, PORCH_FLOOR_HEIGHT, COLORS.porchFloor, COLORS.porchFloor)
  hippedRoof(parts.structure, frameAt(PORCH_CENTRE, 0.8, 0.5), PORCH_ROOF_HEIGHT, 0.35, 0.05, COLORS.roof)
  for (const east of [-0.74, 0.74]) {
    for (const north of [-0.44, 0.44]) {
      prism(
        parts.structure,
        frameAt([PORCH_CENTRE[0] + east, PORCH_CENTRE[1] + north], 0.05, 0.05),
        PORCH_FLOOR_HEIGHT,
        PORCH_ROOF_HEIGHT,
        COLORS.fretwork,
        COLORS.fretwork,
      )
    }
  }
}

function addAnchor(parts: PocketParts, base: UnitPoint) {
  asEntity('anchor', () => addAnchorShapes(parts, base))
}

function addAnchorShapes(parts: PocketParts, base: UnitPoint) {
  prism(parts.structure, frameAt(base, 0.04, 0.04), 0, 1.1, COLORS.anchorIron, COLORS.anchorIron)
  for (const side of [-1, 1]) {
    prism(parts.structure, frameAt([base[0] + side * 0.18, base[1]], 0.18, 0.04), 0.95, 1.02, COLORS.anchorIron, COLORS.anchorIron)
    prism(parts.structure, frameAt([base[0] + side * 0.22, base[1]], 0.22, 0.04), 0.04, 0.1, COLORS.anchorIron, COLORS.anchorIron)
    prism(parts.structure, frameAt([base[0] + side * 0.4, base[1]], 0.04, 0.04), 0.04, 0.4, COLORS.anchorIron, COLORS.anchorIron)
  }
}

function addCannon(parts: PocketParts, centre: UnitPoint) {
  asEntity('cannon', () => {
    prism(parts.structure, frameAt(centre, 0.4, 0.2), 0, 0.2, COLORS.cannonWood, COLORS.cannonWood)
    prism(parts.structure, frameAt([centre[0] + 0.1, centre[1]], 0.45, 0.1), 0.2, 0.42, COLORS.cannon, COLORS.cannon)
  })
}

function addGarden(parts: PocketParts) {
  ANCHOR_BASES.forEach((base) => addAnchor(parts, base))
  addCannon(parts, [-3.2, -1.6])
  addBoatOnLand(parts.structure, [-3.2, 2.6], 90, 1.6)
  addFlagPole(parts.structure, [-2.3, 4.6])
  addFlowerBed(parts, frameAt([-0.75, 1.3], 0.3, 0.25), 7101)
  addFlowerBed(parts, frameAt([1.55, 1.3], 0.3, 0.25), 7102)
  addBench(parts.structure, [-1.4, 1.5], 90)
}

function addBoundary(parts: PocketParts) {
  addHedge(parts.structure, frameAt([-1.6, 5.1], 1, 0.2))
  addHedge(parts.structure, frameAt([2.4, -4], 1, 0.2))
  addHedge(parts.structure, frameAt([-3.9, -3], 0.2, 1))
  addTrees(
    parts,
    [
      [-4.5, 4],
      [2.6, 5.1],
      [4.4, -1],
      [-2.4, -4.2],
    ],
    7200,
  )
}

function build(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'gravel'))
  asEntity('building', () => {
    addVilla(parts)
    addPorch(parts)
  })
  addPlankFence(parts)
  addGarden(parts)
  addBoundary(parts)
}

export const sjofartsmuseum: PocketKit = { build, flatRadius: 6, waterBodies: [], places: {}, walkRoutes: LANES }
