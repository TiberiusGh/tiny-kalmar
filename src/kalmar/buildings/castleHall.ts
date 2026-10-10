import { Color, Vector3 } from 'three'
import { addWindowRow, type WindowRow } from './facade'
import { archedWall, block, type ArchOpening } from './castleBlocks'
import { addBanner } from './castleProps'
import type { CastleLayout } from './castleLayout'
import { WALKWAY_COLOR, WALL_COLOR } from './castleRampart'
import { unitsInFrame } from '../world/globe'
import { surfaceDirection } from '../surfaceMapping'
import type { TangentAxes } from '../surfaceMapping'
import { pointFromFrame, pointInFrame, rectangleRing, subFrame, type OrientedFrame } from './orientedFrame'
import { hippedRoof, lathe, prism, surfacePoint } from './primitives'
import type { TriangleSoup } from './triangleSoup'

export const HALL_HEIGHT = 2.3
const BACK_WALL_THICKNESS = 0.3
const ARCADE_THICKNESS = 0.28
const FLOOR_HEIGHT = 0.06
const ARCH_SPRING_HEIGHT = 1.1
const ARCH_COUNT = 3
const PIER_WIDTH = 0.36
const SINK_DEPTH = 0.3
const ROOF_OVERHANG = 0.12
const ROOF_RISE = 1.25
const KEEP_HALF_SIZE = 0.62
const KEEP_TOP_HEIGHT = 5.2
const KEEP_DOME_STEPS = [[0.7, 0], [0.82, 0.18], [0.7, 0.5], [0.4, 0.85], [0.25, 1.05]]
const KEEP_LANTERN_STEPS = [[0.24, 1.05], [0.24, 1.55]]
const KEEP_SPIRE_STEPS = [[0.32, 1.55], [0.1, 2.1], [0, 2.8]]
const KEEP_WINDOW_ROW: WindowRow = { bottomHeight: 3.4, width: 0.16, height: 0.9, spacing: 0.7 }
const FLOOR_COLOR = new Color('#b5835a')
const FLOOR_EDGE_COLOR = new Color('#8c6a48')
const CARPET_COLOR = new Color('#a63b3b')
const DAIS_COLOR = new Color('#8c7a63')
const DAIS_TOP_COLOR = new Color('#a8957a')
const WOOD_COLOR = new Color('#7b4a2e')
const CUSHION_COLOR = new Color('#a63b3b')
const THRONE_BACK_COLOR = new Color('#2f5fa8')
const GOLD_COLOR = new Color('#f2c54a')
const CLOTH_COLOR = new Color('#f4efe2')
const CLOTH_TOP_COLOR = new Color('#e3d6b6')
const PEWTER_COLOR = new Color('#9aa3ab')
const ROOF_COLOR = new Color('#a9b0ba')
const KEEP_COLOR = new Color('#ebd0bc')
const KEEP_TRIM_COLOR = new Color('#c9b4a0')
const COPPER_COLOR = new Color('#a9cebd')
const OUTER_WINDOW_ROW: WindowRow = { bottomHeight: 1.0, width: 0.3, height: 0.7, spacing: 1.1 }
const TABLE_HALF_LENGTH = 1.5
const TABLE_ACROSS: [number, number] = [-0.05, 0.32]
const TABLE_HEIGHT = 0.5
const MUG_ALONG_OFFSETS = [-1.1, -0.2, 0.7, 1.2]
const BANNER_ALONG_OFFSETS = [-2.1, -1.3, 1.3, 2.1]
const INSIDE_MARGIN = 0.3

function archOpenings(halfLength: number): ArchOpening[] {
  const pitch = (halfLength * 2) / ARCH_COUNT
  return Array.from({ length: ARCH_COUNT }, (_, index) => ({ centre: (index + 0.5 - ARCH_COUNT / 2) * pitch, halfWidth: (pitch - PIER_WIDTH) / 2 }))
}

function addShell(structure: TriangleSoup, frame: OrientedFrame) {
  const { halfLength, halfWidth } = frame
  block(structure, frame, [-halfLength, halfLength], [-halfWidth, -halfWidth + BACK_WALL_THICKNESS], [-SINK_DEPTH, HALL_HEIGHT], WALL_COLOR, WALKWAY_COLOR)
  block(structure, frame, [-halfLength, halfLength], [-halfWidth + BACK_WALL_THICKNESS, halfWidth], [-0.2, FLOOR_HEIGHT], FLOOR_EDGE_COLOR, FLOOR_COLOR)
  archedWall(structure, frame, [halfWidth - ARCADE_THICKNESS, halfWidth], archOpenings(halfLength), ARCH_SPRING_HEIGHT, HALL_HEIGHT, WALL_COLOR, WALKWAY_COLOR)
}

function addThrone(structure: TriangleSoup, frame: OrientedFrame) {
  const wallFace = -frame.halfWidth + BACK_WALL_THICKNESS
  const seatHeight = FLOOR_HEIGHT + 0.14
  block(structure, frame, [-0.6, 0.6], [wallFace, wallFace + 0.5], [FLOOR_HEIGHT, seatHeight], DAIS_COLOR, DAIS_TOP_COLOR)
  block(structure, frame, [-0.27, 0.27], [wallFace + 0.08, wallFace + 0.4], [seatHeight, seatHeight + 0.36], WOOD_COLOR, CUSHION_COLOR)
  block(structure, frame, [-0.3, 0.3], [wallFace, wallFace + 0.1], [seatHeight, seatHeight + 1.36], THRONE_BACK_COLOR, GOLD_COLOR)
  for (const side of [-1, 1]) {
    block(structure, frame, [side * 0.28 - 0.03, side * 0.28 + 0.03], [wallFace + 0.1, wallFace + 0.4], [seatHeight, seatHeight + 0.55], WOOD_COLOR, GOLD_COLOR)
  }
}

function addTable(structure: TriangleSoup, details: TriangleSoup, frame: OrientedFrame) {
  block(structure, frame, [-TABLE_HALF_LENGTH, TABLE_HALF_LENGTH], TABLE_ACROSS, [FLOOR_HEIGHT, TABLE_HEIGHT], CLOTH_COLOR, CLOTH_TOP_COLOR)
  const mugAcross = (TABLE_ACROSS[0] + TABLE_ACROSS[1]) / 2
  for (const along of MUG_ALONG_OFFSETS) {
    const mugCentre = pointFromFrame(frame, along, mugAcross)
    lathe(details, mugCentre, [{ radius: 0.045, height: TABLE_HEIGHT }, { radius: 0.045, height: TABLE_HEIGHT + 0.08 }], 6, PEWTER_COLOR)
  }
}

function addCarpet(details: TriangleSoup, frame: OrientedFrame) {
  const height = FLOOR_HEIGHT + 0.012
  const corner = (along: number, across: number) => surfacePoint(pointFromFrame(frame, along, across), height)
  const start = -frame.halfWidth + BACK_WALL_THICKNESS + 0.5
  details.addOutwardTriangle(corner(-0.35, start), corner(0.35, start), corner(0.35, frame.halfWidth), CARPET_COLOR)
  details.addOutwardTriangle(corner(-0.35, start), corner(0.35, frame.halfWidth), corner(-0.35, frame.halfWidth), CARPET_COLOR)
}

function addBanners(details: TriangleSoup, frame: OrientedFrame) {
  const wallFace = -frame.halfWidth + BACK_WALL_THICKNESS
  for (const along of BANNER_ALONG_OFFSETS) addBanner(details, frame, along, wallFace, 0.9, 1.95)
}

function addOuterWindows(details: TriangleSoup, frame: OrientedFrame) {
  const start = pointFromFrame(frame, -frame.halfLength, -frame.halfWidth)
  const end = pointFromFrame(frame, frame.halfLength, -frame.halfWidth)
  addWindowRow(details, start, end, OUTER_WINDOW_ROW)
}

function addRoof(hallRoof: TriangleSoup, frame: OrientedFrame) {
  hippedRoof(hallRoof, frame, HALL_HEIGHT, ROOF_RISE, ROOF_OVERHANG, ROOF_COLOR)
}

function addKeep(hallRoof: TriangleSoup, frame: OrientedFrame) {
  const keep = subFrame(frame, [0, 0], [KEEP_HALF_SIZE, KEEP_HALF_SIZE])
  const cornice = subFrame(frame, [0, 0], [KEEP_HALF_SIZE + 0.07, KEEP_HALF_SIZE + 0.07])
  const ring = rectangleRing(keep)
  prism(hallRoof, keep, HALL_HEIGHT - 0.3, KEEP_TOP_HEIGHT, KEEP_COLOR, KEEP_COLOR)
  prism(hallRoof, cornice, KEEP_TOP_HEIGHT - 0.14, KEEP_TOP_HEIGHT, KEEP_TRIM_COLOR, KEEP_TRIM_COLOR)
  ring.forEach((start, index) => addWindowRow(hallRoof, start, ring[(index + 1) % ring.length], KEEP_WINDOW_ROW))
  lathe(hallRoof, keep.centre, KEEP_DOME_STEPS.map(([radius, rise]) => ({ radius, height: KEEP_TOP_HEIGHT + rise })), 8, COPPER_COLOR, Math.PI / 8)
  lathe(hallRoof, keep.centre, KEEP_LANTERN_STEPS.map(([radius, rise]) => ({ radius, height: KEEP_TOP_HEIGHT + rise })), 6, KEEP_COLOR)
  lathe(hallRoof, keep.centre, KEEP_SPIRE_STEPS.map(([radius, rise]) => ({ radius, height: KEEP_TOP_HEIGHT + rise })), 6, COPPER_COLOR)
}

export function addHall(structure: TriangleSoup, details: TriangleSoup, hallRoof: TriangleSoup, layout: CastleLayout) {
  const { frame } = layout.hall
  addShell(structure, frame)
  addThrone(structure, frame)
  addTable(structure, details, frame)
  addCarpet(details, frame)
  addBanners(details, frame)
  addOuterWindows(details, frame)
  addRoof(hallRoof, frame)
  addKeep(hallRoof, frame)
}

function localAxes(): TangentAxes {
  const up = surfaceDirection([0, 0])
  const eastProbe = surfaceDirection([1, 0])
  const east = eastProbe.sub(up.clone().multiplyScalar(eastProbe.dot(up))).normalize()
  return { up, east, north: new Vector3().crossVectors(up, east) }
}

export function hallContainment(frame: OrientedFrame) {
  const axes = localAxes()
  return (direction: Vector3) => {
    const [along, across] = pointInFrame(frame, unitsInFrame(axes, direction))
    return Math.abs(along) <= frame.halfLength + INSIDE_MARGIN && Math.abs(across) <= frame.halfWidth + INSIDE_MARGIN
  }
}
