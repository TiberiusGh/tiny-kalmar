import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { circleRing } from '../../../buildings/orientedFrame'
import { addArchedWindow } from '../../../buildings/archedWindow'
import { flatCap, lathe, prism, surfacePoint } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addPad, frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { addSlantedBox } from '../../slantedBox'
import { addRuinWall, addTowerStub, type WallBay } from './ruinWalls'

const PLATEAU_CENTRE: UnitPoint = [-0.45, 0.6]
const PLATEAU_HEIGHT = 0.6
const PLATEAU_TOP_RADIUS = 3.1
const PLATEAU_SEGMENTS = 10
const WALL_HALF_LENGTH = 2
const WALL_HALF_WIDTH = 1.45
const RAMP_FOOT: UnitPoint = [0, -4.3]
const RAMP_TOP: UnitPoint = [0, -2.6]
const RAMP_HALF_WIDTH = 0.65
const BIG_TOWER_RADIUS = 0.85
const BIG_TOWER_TOPS = [2.6, 2.4, 2.7, 2.0, 1.7, 2.1, 2.5, 2.6]
const SMALL_TOWER_RADIUS = 0.55
const SMALL_TOWER_TOPS = [2.1, 1.9, 1.6, 1.4, 1.8, 2.0, 2.2, 2.0]

const COLORS = {
  cliff: new Color('#a8997f'),
  cliffLower: new Color('#938670'),
  plateauTop: new Color('#7a7a4a'),
  ramp: new Color('#a8997f'),
  flagstone: new Color('#cbb98e'),
  slit: new Color('#3b3a3c'),
  rubble: new Color('#a09274'),
  dressing: new Color('#c1b397'),
  ledge: new Color('#958870'),
}
const BIG_TOWER_OPENINGS = [
  { angle: 0.5, bottom: 0.9, width: 0.3, height: 0.6 },
  { angle: 1.5, bottom: 0.9, width: 0.3, height: 0.6 },
  { angle: 1.0, bottom: 0.25, width: 0.14, height: 0.4 },
]

function windowRun(windowCount: number, top: number): WallBay[] {
  const run: WallBay[] = [{ width: 0.5, top: top + 0.05 }]
  for (let window = 0; window < windowCount; window++) run.push({ width: 0.3, top, hasWindow: true }, { width: 0.5, top: top + 0.05 })
  return run
}

const SOUTH_BAYS: WallBay[] = [
  { width: 0.5, top: 1.77 },
  { width: 0.3, top: 1.7, hasWindow: true },
  { width: 0.5, top: 1.84 },
  { width: 0.3, top: 1.7, hasWindow: true },
  { width: 0.15, top: 1.56 },
  { width: 1.4, top: 0 },
  { width: 0.45, top: 1.77 },
  { width: 0.3, top: 1.63, hasWindow: true },
  { width: 0.1, top: 1.43 },
]
const EAST_BAYS: WallBay[] = [...windowRun(2, 1.7), { width: 0.8, top: 0.68 }]
const NORTH_BAYS: WallBay[] = [...windowRun(4, 1.7), { width: 0.3, top: 0.88 }]
const WEST_BAYS: WallBay[] = [{ width: 0.8, top: 0.75 }, ...windowRun(2, 1.65)]
const RUBBLE_BLOCKS: { offset: UnitPoint; size: number; height: number }[] = [
  { offset: [-1.1, 0.5], size: 0.22, height: 0.25 },
  { offset: [0.9, -0.6], size: 0.18, height: 0.2 },
  { offset: [-0.2, 0.9], size: 0.25, height: 0.18 },
]

function offsetFromCentre(east: number, north: number): UnitPoint {
  return [PLATEAU_CENTRE[0] + east, PLATEAU_CENTRE[1] + north]
}

function addPlateau(parts: PocketParts) {
  const profileLower = [
    { radius: 3.55, height: -0.3 },
    { radius: 3.42, height: 0.3 },
    { radius: 3.42, height: 0.35 },
    { radius: 3.4, height: 0.35 },
  ]
  const profileUpper = [
    { radius: 3.4, height: 0.35 },
    { radius: PLATEAU_TOP_RADIUS, height: PLATEAU_HEIGHT },
  ]
  lathe(parts.structure, PLATEAU_CENTRE, profileLower, PLATEAU_SEGMENTS, COLORS.cliffLower)
  lathe(
    parts.structure,
    PLATEAU_CENTRE,
    [
      { radius: 3.47, height: 0.28 },
      { radius: 3.47, height: 0.33 },
    ],
    PLATEAU_SEGMENTS,
    COLORS.ledge,
  )
  lathe(parts.structure, PLATEAU_CENTRE, profileUpper, PLATEAU_SEGMENTS, COLORS.cliff)
  flatCap(parts.structure, circleRing(PLATEAU_CENTRE, PLATEAU_TOP_RADIUS, PLATEAU_SEGMENTS, 0), PLATEAU_HEIGHT, COLORS.plateauTop)
}

function addRamp(parts: PocketParts) {
  const rampLength = RAMP_TOP[1] - RAMP_FOOT[1]
  addSlantedBox(parts.structure, {
    start: RAMP_FOOT,
    end: RAMP_TOP,
    halfWidth: RAMP_HALF_WIDTH,
    bottomHeightAt: ([, north]) => ((north - RAMP_FOOT[1]) / rampLength) * PLATEAU_HEIGHT - 0.2,
    topHeightAt: ([, north]) => ((north - RAMP_FOOT[1]) / rampLength) * PLATEAU_HEIGHT,
    sideColor: COLORS.cliff,
    topColor: COLORS.ramp,
    hasEndCaps: true,
  })
}

function addWalls(parts: PocketParts) {
  const [west, east] = [-WALL_HALF_LENGTH, WALL_HALF_LENGTH]
  const [south, north] = [-WALL_HALF_WIDTH, WALL_HALF_WIDTH]
  addRuinWall(parts.structure, offsetFromCentre(west, south), offsetFromCentre(east, south), PLATEAU_HEIGHT, SOUTH_BAYS)
  addRuinWall(parts.structure, offsetFromCentre(east, south), offsetFromCentre(east, north), PLATEAU_HEIGHT, EAST_BAYS)
  addRuinWall(parts.structure, offsetFromCentre(west, north), offsetFromCentre(east, north), PLATEAU_HEIGHT, NORTH_BAYS)
  addRuinWall(parts.structure, offsetFromCentre(west, south), offsetFromCentre(west, north), PLATEAU_HEIGHT, WEST_BAYS)
}

function addTowers(parts: PocketParts) {
  const bigCentre = offsetFromCentre(WALL_HALF_LENGTH, WALL_HALF_WIDTH)
  addTowerStub(parts.structure, bigCentre, PLATEAU_HEIGHT, BIG_TOWER_RADIUS, BIG_TOWER_TOPS)
  const smallCorners: UnitPoint[] = [
    [WALL_HALF_LENGTH, -WALL_HALF_WIDTH],
    [-WALL_HALF_LENGTH, -WALL_HALF_WIDTH],
    [-WALL_HALF_LENGTH, WALL_HALF_WIDTH],
  ]
  for (const [east, north] of smallCorners) addTowerStub(parts.structure, offsetFromCentre(east, north), PLATEAU_HEIGHT, SMALL_TOWER_RADIUS, SMALL_TOWER_TOPS)
  for (const opening of BIG_TOWER_OPENINGS) {
    const facing: UnitPoint = [Math.cos(opening.angle), Math.sin(opening.angle)]
    const centre: UnitPoint = [bigCentre[0] + facing[0] * BIG_TOWER_RADIUS * 0.96, bigCentre[1] + facing[1] * BIG_TOWER_RADIUS * 0.96]
    addArchedWindow(
      parts.details,
      { centre, facing, bottom: PLATEAU_HEIGHT + opening.bottom, width: opening.width, height: opening.height, surround: 0.05 },
      { pane: COLORS.slit, surround: COLORS.dressing },
    )
  }
}

function addCourtyard(parts: PocketParts) {
  addPad(parts.details, frameAt(PLATEAU_CENTRE, WALL_HALF_LENGTH - 0.2, WALL_HALF_WIDTH - 0.2), PLATEAU_HEIGHT + 0.03, COLORS.flagstone)
  for (const block of RUBBLE_BLOCKS) {
    const centre = offsetFromCentre(block.offset[0], block.offset[1])
    prism(parts.structure, frameAt(centre, block.size, block.size, 20), PLATEAU_HEIGHT, PLATEAU_HEIGHT + block.height, COLORS.rubble, COLORS.rubble)
  }
}

export function addBorgholmRuin(parts: PocketParts) {
  asEntity('building', () => {
    addPlateau(parts)
    addRamp(parts)
    addWalls(parts)
    addTowers(parts)
    addCourtyard(parts)
    parts.footprints.push({ position: surfacePoint(PLATEAU_CENTRE, 0), radius: 3.4 })
  })
}
