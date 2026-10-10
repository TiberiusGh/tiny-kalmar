import { Color } from 'three'
import { circleRing } from '../../../buildings/orientedFrame'
import { flatCap, lathe, prism, surfacePoint } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addPad, frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { addSlantedBox } from '../../slantedBox'
import { addRuinWall, addTowerStub, type WallBay } from './ruinWalls'

const PLATEAU_CENTRE: UnitPoint = [1, 2.6]
const PLATEAU_HEIGHT = 0.9
const PLATEAU_TOP_RADIUS = 3.1
const PLATEAU_SEGMENTS = 10
const WALL_HALF_LENGTH = 2
const WALL_HALF_WIDTH = 1.45
const RAMP_FOOT: UnitPoint = [1.2, -3.8]
const RAMP_TOP: UnitPoint = [1.2, -0.3]
const RAMP_HALF_WIDTH = 0.65
const TOWER_RADIUS = 0.85
const TOWER_TOP_HEIGHTS = [3, 2.8, 2.2, 1.5, 1.2, 1.8, 2.6, 3]

const COLORS = {
  cliff: new Color('#f2ebd6'),
  cliffLower: new Color('#dcd3ba'),
  plateauTop: new Color('#c6d08f'),
  ramp: new Color('#efe5c9'),
  flagstone: new Color('#e2d8c3'),
  slit: new Color('#3b3a3c'),
  rubble: new Color('#bdb59f'),
}

const SOUTH_BAYS: WallBay[] = [{ width: 0.45, top: 2.3 }, { width: 0.8, top: 1.9, hasWindow: true }, { width: 0.5, top: 2.1 }, { width: 1.4, top: 0 }, { width: 0.45, top: 1.9 }, { width: 0.4, top: 2.5 }]
const EAST_BAYS: WallBay[] = [{ width: 0.4, top: 2.3 }, { width: 0.9, top: 1.95, hasWindow: true }, { width: 0.5, top: 2 }, { width: 0.7, top: 0.6 }, { width: 0.4, top: 2.4 }]
const NORTH_BAYS: WallBay[] = [{ width: 0.45, top: 2.6 }, { width: 0.8, top: 2, hasWindow: true }, { width: 0.5, top: 2.4 }, { width: 0.7, top: 0.9 }, { width: 0.45, top: 1.8 }, { width: 0.8, top: 2.1, hasWindow: true }, { width: 0.3, top: 2.6 }]
const WEST_BAYS: WallBay[] = [{ width: 0.4, top: 2 }, { width: 0.9, top: 1.9, hasWindow: true }, { width: 0.5, top: 2.2 }, { width: 0.7, top: 0.7 }, { width: 0.4, top: 1.5 }]
const RUBBLE_BLOCKS: { offset: UnitPoint; size: number; height: number }[] = [
  { offset: [-1.1, 0.5], size: 0.22, height: 0.25 },
  { offset: [0.9, -0.6], size: 0.18, height: 0.2 },
  { offset: [-0.2, 0.9], size: 0.25, height: 0.18 },
]

function offsetFromCentre(east: number, north: number): UnitPoint {
  return [PLATEAU_CENTRE[0] + east, PLATEAU_CENTRE[1] + north]
}

function addPlateau(parts: PocketParts) {
  const profileLower = [{ radius: 3.55, height: -0.3 }, { radius: 3.4, height: 0.35 }]
  const profileUpper = [{ radius: 3.4, height: 0.35 }, { radius: PLATEAU_TOP_RADIUS, height: PLATEAU_HEIGHT }]
  lathe(parts.structure, PLATEAU_CENTRE, profileLower, PLATEAU_SEGMENTS, COLORS.cliffLower)
  lathe(parts.structure, PLATEAU_CENTRE, profileUpper, PLATEAU_SEGMENTS, COLORS.cliff)
  flatCap(parts.structure, circleRing(PLATEAU_CENTRE, PLATEAU_TOP_RADIUS, PLATEAU_SEGMENTS, 0), PLATEAU_HEIGHT, COLORS.plateauTop)
}

function addRamp(parts: PocketParts) {
  const rampLength = RAMP_TOP[1] - RAMP_FOOT[1]
  addSlantedBox(parts.structure, {
    start: RAMP_FOOT,
    end: RAMP_TOP,
    halfWidth: RAMP_HALF_WIDTH,
    bottomHeightAt: ([, north]) => ((north - RAMP_FOOT[1]) / rampLength) * PLATEAU_HEIGHT - 0.4,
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

function addTower(parts: PocketParts) {
  const centre = offsetFromCentre(WALL_HALF_LENGTH, WALL_HALF_WIDTH)
  addTowerStub(parts.structure, centre, PLATEAU_HEIGHT, TOWER_RADIUS, TOWER_TOP_HEIGHTS)
  for (const angle of [0.6, 1.4, 2.4]) {
    const slit: UnitPoint = [centre[0] + Math.cos(angle) * TOWER_RADIUS, centre[1] + Math.sin(angle) * TOWER_RADIUS]
    prism(parts.details, frameAt(slit, 0.05, 0.05), PLATEAU_HEIGHT + 1.1, PLATEAU_HEIGHT + 1.7, COLORS.slit, COLORS.slit)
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
  addPlateau(parts)
  addRamp(parts)
  addWalls(parts)
  addTower(parts)
  addCourtyard(parts)
  parts.footprints.push({ position: surfacePoint(PLATEAU_CENTRE, 0), radius: 3.4 })
}
