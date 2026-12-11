import { Color } from 'three'
import { addWindowRow, type WindowRow } from './facade'
import { archway, block, type Range } from './castleBlocks'
import { addCopperHelmet } from './castleHelmet'
import { RAMPART_HEIGHT, type CastleWing } from './castleLayout'
import { RENDER_COLOR, STONE_COLOR, TRIM_COLOR } from './castleTowers'
import { leftPerpendicular, pointFromFrame, rectangleRing, subFrame, type OrientedFrame } from './orientedFrame'
import { prism } from './primitives'
import type { TriangleSoup } from './triangleSoup'
import { wallPanel, wallSurface } from './wallTrim'

export const GATE_TOWER_HALF_SIZE = 0.8
const KALMAR_BLUE = new Color('#2f5fa8')
const KALMAR_GOLD = new Color('#f2c54a')
const WALL_THICKNESS = 0.2
const TOWER_TOP = RAMPART_HEIGHT + 2.5
const PASSAGE_HALF_WIDTH = 0.36
const PASSAGE_SPRING = RAMPART_HEIGHT + 1.15
const CEILING_BOTTOM = PASSAGE_SPRING + PASSAGE_HALF_WIDTH + 0.05
const CORBEL_RANGE: Range = [RAMPART_HEIGHT - 0.15, RAMPART_HEIGHT + 0.12]
const CORNICE_OVERHANG = 0.08
const HELMET_HEIGHT_SCALE = 0.95
const FACE_WINDOWS: WindowRow = { bottomHeight: TOWER_TOP - 1.05, width: 0.22, height: 0.45, spacing: 0.55 }
const SIDE_WINDOWS: WindowRow = { bottomHeight: TOWER_TOP - 0.85, width: 0.18, height: 0.32, spacing: 1.6 }
const ARMS_BOTTOM = RAMPART_HEIGHT + 0.35
const STONE_DRESSING = { trim: TRIM_COLOR }
const GATE_JAMB_WIDTH = 0.14
const GATE_LINTEL_HEIGHT = 0.16
const PORTAL_OUTSET = 0.03
const PORTAL_HALF_SPAN = 1.2

function towerFrame(wing: CastleWing): OrientedFrame {
  return subFrame(wing.frame, [0, 0], [GATE_TOWER_HALF_SIZE, GATE_TOWER_HALF_SIZE])
}

function endWallFrame(frame: OrientedFrame, side: -1 | 1): OrientedFrame {
  return {
    centre: pointFromFrame(frame, side * (GATE_TOWER_HALF_SIZE - WALL_THICKNESS / 2), 0),
    alongAxis: frame.acrossAxis,
    acrossAxis: leftPerpendicular(frame.acrossAxis),
    halfLength: GATE_TOWER_HALF_SIZE,
    halfWidth: WALL_THICKNESS / 2,
  }
}

function addEndWall(structure: TriangleSoup, frame: OrientedFrame, side: -1 | 1) {
  const wall = endWallFrame(frame, side)
  const thickness: Range = [-WALL_THICKNESS / 2, WALL_THICKNESS / 2]
  block(structure, wall, [-GATE_TOWER_HALF_SIZE, -PASSAGE_HALF_WIDTH], thickness, [RAMPART_HEIGHT, TOWER_TOP], RENDER_COLOR, RENDER_COLOR)
  block(structure, wall, [PASSAGE_HALF_WIDTH, GATE_TOWER_HALF_SIZE], thickness, [RAMPART_HEIGHT, TOWER_TOP], RENDER_COLOR, RENDER_COLOR)
  archway(structure, wall, thickness, { centre: 0, halfWidth: PASSAGE_HALF_WIDTH }, PASSAGE_SPRING, TOWER_TOP, RENDER_COLOR, RENDER_COLOR)
}

function sideWallRange(side: -1 | 1): Range {
  const inner = GATE_TOWER_HALF_SIZE - WALL_THICKNESS
  if (side === -1) return [-GATE_TOWER_HALF_SIZE, -inner]
  return [inner, GATE_TOWER_HALF_SIZE]
}

function addShell(structure: TriangleSoup, frame: OrientedFrame) {
  const inner = GATE_TOWER_HALF_SIZE - WALL_THICKNESS
  prism(
    structure,
    subFrame(frame, [0, -GATE_TOWER_HALF_SIZE + 0.15], [GATE_TOWER_HALF_SIZE, 0.15]),
    CORBEL_RANGE[0],
    CORBEL_RANGE[1],
    STONE_COLOR,
    STONE_COLOR,
    true,
  )
  prism(
    structure,
    subFrame(frame, [0, GATE_TOWER_HALF_SIZE - 0.15], [GATE_TOWER_HALF_SIZE, 0.15]),
    CORBEL_RANGE[0],
    CORBEL_RANGE[1],
    STONE_COLOR,
    STONE_COLOR,
    true,
  )
  for (const side of [-1, 1] as const) {
    block(structure, frame, [-GATE_TOWER_HALF_SIZE, GATE_TOWER_HALF_SIZE], sideWallRange(side), [RAMPART_HEIGHT, TOWER_TOP], RENDER_COLOR, RENDER_COLOR)
  }
  addEndWall(structure, frame, -1)
  addEndWall(structure, frame, 1)
  prism(structure, subFrame(frame, [0, 0], [inner, inner]), CEILING_BOTTOM, TOWER_TOP, RENDER_COLOR, RENDER_COLOR, true)
  const cornice = subFrame(frame, [0, 0], [GATE_TOWER_HALF_SIZE + CORNICE_OVERHANG, GATE_TOWER_HALF_SIZE + CORNICE_OVERHANG])
  prism(structure, cornice, TOWER_TOP - 0.12, TOWER_TOP, TRIM_COLOR, TRIM_COLOR, true)
}

function addFaceDetails(details: TriangleSoup, frame: OrientedFrame) {
  const ring = rectangleRing(frame)
  const [outerStart, outerEnd] = [ring[0], ring[1]]
  addWindowRow(details, outerStart, outerEnd, FACE_WINDOWS, -1, STONE_DRESSING)
  addWindowRow(details, ring[2], ring[3], FACE_WINDOWS, -1, STONE_DRESSING)
  addWindowRow(details, ring[1], ring[2], SIDE_WINDOWS, -1, STONE_DRESSING)
  addWindowRow(details, ring[3], ring[0], SIDE_WINDOWS, -1, STONE_DRESSING)
  const face = wallSurface(outerStart, outerEnd)
  wallPanel(details, face, 0.5, 0.5, ARMS_BOTTOM, 0.6, 0.02, TRIM_COLOR)
  wallPanel(details, face, 0.5, 0.4, ARMS_BOTTOM + 0.05, 0.5, 0.035, KALMAR_BLUE)
  wallPanel(details, face, 0.5, 0.4, ARMS_BOTTOM + 0.25, 0.1, 0.045, KALMAR_GOLD)
  wallPanel(details, face, 0.5, 0.1, ARMS_BOTTOM + 0.05, 0.5, 0.045, KALMAR_GOLD)
}

function addGatePortal(details: TriangleSoup, wing: CastleWing, gateHalfWidth: number, gateHeight: number) {
  const { frame } = wing
  const face = wallSurface(pointFromFrame(frame, -PORTAL_HALF_SPAN, -frame.halfWidth), pointFromFrame(frame, PORTAL_HALF_SPAN, -frame.halfWidth))
  const fractionAt = (along: number) => (along + PORTAL_HALF_SPAN) / (PORTAL_HALF_SPAN * 2)
  for (const side of [-1, 1]) {
    wallPanel(details, face, fractionAt(side * (gateHalfWidth + GATE_JAMB_WIDTH / 2)), GATE_JAMB_WIDTH, 0.04, gateHeight, PORTAL_OUTSET, STONE_COLOR)
  }
  wallPanel(details, face, 0.5, (gateHalfWidth + GATE_JAMB_WIDTH) * 2 + 0.08, gateHeight, GATE_LINTEL_HEIGHT, PORTAL_OUTSET, STONE_COLOR)
}

function helmetStartAngle(frame: OrientedFrame) {
  return Math.atan2(frame.alongAxis[1], frame.alongAxis[0]) + Math.PI / 4
}

export function gateTowerSpan(): Range {
  return [-GATE_TOWER_HALF_SIZE, GATE_TOWER_HALF_SIZE]
}

export function addGateTower(structure: TriangleSoup, details: TriangleSoup, wing: CastleWing, gateHalfWidth: number, gateHeight: number) {
  const frame = towerFrame(wing)
  addShell(structure, frame)
  addFaceDetails(details, frame)
  addGatePortal(details, wing, gateHalfWidth, gateHeight)
  const radius = (GATE_TOWER_HALF_SIZE + CORNICE_OVERHANG) * Math.SQRT2
  addCopperHelmet(
    structure,
    { centre: frame.centre, baseHeight: TOWER_TOP, radius, heightScale: HELMET_HEIGHT_SCALE, segmentCount: 4, startAngle: helmetStartAngle(frame) },
    true,
  )
}
