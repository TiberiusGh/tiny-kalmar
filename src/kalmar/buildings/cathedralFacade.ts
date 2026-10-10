import { Color, type Vector3 } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { addDoor, addWindow, addWindowRow, slotCount, type WindowRow } from './facade'
import { pointFromFrame, rectangleRing, subFrame, type OrientedFrame } from './orientedFrame'
import { lathe, prism, surfacePoint } from './primitives'
import type { TriangleSoup } from './triangleSoup'
import { wallPanel, wallSurface } from './wallTrim'

export const STONE = new Color('#cfcabd')
const DOOR = new Color('#3f4a42')
const PEDIMENT_COLOR = new Color('#dcd8cc')
export const BODY_HEIGHT = 3
export const PLINTH_HEIGHT = 0.35
const CATHEDRAL_PEDIMENT: PedimentSpec = { halfWidth: 1.45, baseHeight: BODY_HEIGHT, rise: 0.95, depth: 0.12, faceColor: PEDIMENT_COLOR, edgeColor: STONE }
const PILASTER_WIDTH = 0.15
const PILASTER_OUTSET = 0.035
const STRING_COURSE_HEIGHT = 1.5
const SIDE_LOWER_WINDOWS: WindowRow = { bottomHeight: 0.5, width: 0.3, height: 0.8, spacing: 1.1 }
const SIDE_UPPER_WINDOWS: WindowRow = { bottomHeight: 1.7, width: 0.3, height: 1.0, spacing: 1.1 }
const FRONT_LOWER_WINDOW: WindowRow = { bottomHeight: 0.5, width: 0.3, height: 0.8, spacing: 1 }
const FRONT_UPPER_WINDOW: WindowRow = { bottomHeight: 1.75, width: 0.3, height: 0.95, spacing: 1 }
const FRONT_CENTRE_UPPER_WINDOW: WindowRow = { bottomHeight: 1.65, width: 0.5, height: 1.1, spacing: 1 }
const PEDIMENT_ROUND_WINDOW: WindowRow = { bottomHeight: 3.3, width: 0.26, height: 0.26, spacing: 1 }
const FRONT_WINDOW_ALONG_OFFSET = 1.2
const END_PILASTER_SPACING = 1.2
const STONE_DRESSING = { trim: STONE }

function wallFraction(frame: OrientedFrame, along: number) {
  return (along + frame.halfLength) / (frame.halfLength * 2)
}

function addPilasters(details: TriangleSoup, start: UnitPoint, end: UnitPoint, spacing: number) {
  const wall = wallSurface(start, end)
  const count = slotCount(start, end, spacing)
  for (let line = 0; line <= count; line++) {
    wallPanel(details, wall, line / count, PILASTER_WIDTH, PLINTH_HEIGHT, BODY_HEIGHT - PLINTH_HEIGHT - 0.14, PILASTER_OUTSET, STONE)
  }
  wallPanel(details, wall, 0.5, wall.length, STRING_COURSE_HEIGHT, 0.1, PILASTER_OUTSET, STONE)
}

export function addSideWall(details: TriangleSoup, start: UnitPoint, end: UnitPoint) {
  addPilasters(details, start, end, SIDE_LOWER_WINDOWS.spacing)
  addWindowRow(details, start, end, SIDE_LOWER_WINDOWS, -1, STONE_DRESSING)
  addWindowRow(details, start, end, SIDE_UPPER_WINDOWS, -1, STONE_DRESSING)
}

export interface PedimentSpec {
  halfWidth: number
  baseHeight: number
  rise: number
  depth: number
  faceColor: Color
  edgeColor: Color
}

export function addPedimentSlab(structure: TriangleSoup, frame: OrientedFrame, side: -1 | 1, spec: PedimentSpec) {
  const corner = (along: number, depthOffset: number, height: number): Vector3 => surfacePoint(pointFromFrame(frame, along, side * (frame.halfWidth + depthOffset)), height)
  const outward = corner(0, 1, 0).sub(corner(0, 0, 0))
  const triangleAt = (depthOffset: number) => [
    corner(-spec.halfWidth, depthOffset, spec.baseHeight),
    corner(spec.halfWidth, depthOffset, spec.baseHeight),
    corner(0, depthOffset, spec.baseHeight + spec.rise),
  ]
  const front = triangleAt(spec.depth)
  const back = triangleAt(0)
  structure.addFacingTriangle(front[0], front[1], front[2], outward, spec.faceColor)
  structure.addFacingTriangle(back[0], back[1], back[2], outward.clone().negate(), spec.faceColor)
  structure.addOutwardTriangle(front[0], back[0], back[2], spec.edgeColor)
  structure.addOutwardTriangle(front[0], back[2], front[2], spec.edgeColor)
  structure.addOutwardTriangle(front[1], front[2], back[2], spec.edgeColor)
  structure.addOutwardTriangle(front[1], back[2], back[1], spec.edgeColor)
}

function endWall(frame: OrientedFrame, side: -1 | 1): [UnitPoint, UnitPoint] {
  const ring = rectangleRing(frame)
  if (side === -1) return [ring[0], ring[1]]
  return [ring[2], ring[3]]
}

function addPediment(structure: TriangleSoup, details: TriangleSoup, frame: OrientedFrame, side: -1 | 1) {
  addPedimentSlab(structure, frame, side, CATHEDRAL_PEDIMENT)
  const [start, end] = endWall(frame, side)
  addWindow(details, start, end, 0.5, PEDIMENT_ROUND_WINDOW, STONE_DRESSING)
}

function addEndWindows(details: TriangleSoup, frame: OrientedFrame, side: -1 | 1) {
  const [start, end] = endWall(frame, side)
  addPilasters(details, start, end, END_PILASTER_SPACING)
  for (const along of [-FRONT_WINDOW_ALONG_OFFSET, FRONT_WINDOW_ALONG_OFFSET]) {
    const fraction = wallFraction(frame, side * along)
    addWindow(details, start, end, fraction, FRONT_UPPER_WINDOW, STONE_DRESSING)
    addWindow(details, start, end, fraction, FRONT_LOWER_WINDOW, STONE_DRESSING)
  }
  addWindow(details, start, end, 0.5, FRONT_CENTRE_UPPER_WINDOW, STONE_DRESSING)
  if (side === 1) addWindow(details, start, end, 0.5, FRONT_LOWER_WINDOW, STONE_DRESSING)
}

function addColumn(structure: TriangleSoup, frame: OrientedFrame, along: number, across: number) {
  const centre = pointFromFrame(frame, along, across)
  lathe(structure, centre, [{ radius: 0.09, height: -0.05 }, { radius: 0.07, height: 0.15 }, { radius: 0.07, height: 1.3 }, { radius: 0.1, height: 1.38 }], 6, STONE)
}

function addPortal(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame) {
  const portalFrame = subFrame(bodyFrame, [0, -bodyFrame.halfWidth - 0.18], [0.5, 0.18])
  prism(structure, portalFrame, -0.3, 1.5, STONE, PEDIMENT_COLOR)
  const frontFace = rectangleRing(portalFrame)
  addDoor(details, frontFace[0], frontFace[1], 0.5, 0.55, 1.1, DOOR, STONE)
  for (const side of [-1, 1]) addColumn(structure, bodyFrame, side * 0.62, -bodyFrame.halfWidth - 0.38)
}

export function addEndFacade(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame) {
  for (const side of [-1, 1] as const) {
    addPediment(structure, details, bodyFrame, side)
    addEndWindows(details, bodyFrame, side)
  }
  addPortal(structure, details, bodyFrame)
}
