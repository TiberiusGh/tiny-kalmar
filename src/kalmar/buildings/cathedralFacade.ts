import { Color, type Vector3 } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { addArchedWindow, type ArchedWindow } from './archedWindow'
import { pointFromFrame, subFrame, type OrientedFrame } from './orientedFrame'
import { prism, surfacePoint } from './primitives'
import type { TriangleSoup } from './triangleSoup'
import { localWallSurface, wallBox, wallPanel } from './wallTrim'

export const OCHRE = new Color('#ddaa66')
export const STONE = new Color('#c9bcaa')
const PANE = new Color('#2e3a44')
const DOOR = new Color('#3f4a42')
const TYMPANUM = new Color('#d8cdbd')
const GILT = new Color('#e3bd5a')
export const BODY_HEIGHT = 3
export const PLINTH_HEIGHT = 0.35
export const TOWER_HALF_SIZE = 0.55
const ENTABLATURE_HEIGHT = 0.3
const PILASTER_WIDTH = 0.18
const PILASTER_OUTSET = 0.04
const CAPITAL_HEIGHT = 0.1
const CAPITAL_OVERHANG = 0.03
const FRONTISPIECE_HALF_LENGTH = 1.15
const FRONTISPIECE_DEPTH = 0.15
const FRONTISPIECE_PILASTERS = [-1.0, -0.42, 0.42, 1.0]
const PEDIMENT_RISE = 0.85
const PEDIMENT_OVERHANG = 0.08
const BAY_WINDOW_ALONG = 1.5
const TALL_WINDOW = { bottom: 0.75, width: 0.42, height: 1.85, surround: 0.07 }
const UPPER_PORTAL_WINDOW = { bottom: 1.75, width: 0.4, height: 0.95, surround: 0.07 }
const PORTAL_DOOR = { bottom: 0.02, width: 0.56, height: 1.35, surround: 0.09 }
const END_WINDOW = { bottom: 0.7, width: 0.55, height: 2.0, surround: 0.08 }
const END_PILASTER_ACROSS = 0.75
const WINDOW_COLORS = { pane: PANE, surround: STONE }
const DOOR_COLORS = { pane: DOOR, surround: STONE }

export interface PedimentSpec {
  halfWidth: number
  baseHeight: number
  rise: number
  depth: number
  faceColor: Color
  edgeColor: Color
}

export function addPedimentSlab(structure: TriangleSoup, frame: OrientedFrame, side: -1 | 1, spec: PedimentSpec) {
  const corner = (along: number, depthOffset: number, height: number): Vector3 =>
    surfacePoint(pointFromFrame(frame, along, side * (frame.halfWidth + depthOffset)), height)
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

interface Face {
  frame: OrientedFrame
  side: -1 | 1
}

function facingOf(face: Face): UnitPoint {
  return [face.frame.acrossAxis[0] * face.side, face.frame.acrossAxis[1] * face.side]
}

function facePoint(face: Face, along: number, depthOffset = 0): UnitPoint {
  return pointFromFrame(face.frame, along, face.side * (face.frame.halfWidth + depthOffset))
}

function addPilaster(details: TriangleSoup, face: Face, along: number, depthOffset: number, topHeight: number) {
  const wall = localWallSurface(facePoint(face, along, depthOffset), facingOf(face), 1)
  const shaftTop = topHeight - CAPITAL_HEIGHT
  wallPanel(details, wall, 0.5, PILASTER_WIDTH, PLINTH_HEIGHT, shaftTop - PLINTH_HEIGHT, PILASTER_OUTSET, STONE)
  wallBox(
    details,
    wall,
    {
      centreFraction: 0.5,
      width: PILASTER_WIDTH + CAPITAL_OVERHANG * 2,
      bottom: shaftTop,
      height: CAPITAL_HEIGHT,
      backOutset: 0,
      frontOutset: PILASTER_OUTSET + CAPITAL_OVERHANG,
      isSolid: true,
    },
    STONE,
  )
}

function addWindowAt(
  details: TriangleSoup,
  face: Face,
  along: number,
  depthOffset: number,
  spec: Omit<ArchedWindow, 'centre' | 'facing'>,
  colors = WINDOW_COLORS,
) {
  addArchedWindow(details, { ...spec, centre: facePoint(face, along, depthOffset), facing: facingOf(face) }, colors)
}

function faceFrame(bodyFrame: OrientedFrame, isLongFace: boolean): OrientedFrame {
  if (isLongFace) return bodyFrame
  return {
    centre: bodyFrame.centre,
    alongAxis: bodyFrame.acrossAxis,
    acrossAxis: [-bodyFrame.alongAxis[0], -bodyFrame.alongAxis[1]],
    halfLength: bodyFrame.halfWidth,
    halfWidth: bodyFrame.halfLength,
  }
}

function addFrontispiece(structure: TriangleSoup, details: TriangleSoup, face: Face, hasPortal: boolean) {
  const block = subFrame(
    face.frame,
    [0, face.side * (face.frame.halfWidth + FRONTISPIECE_DEPTH / 2 - 0.05)],
    [FRONTISPIECE_HALF_LENGTH, FRONTISPIECE_DEPTH / 2 + 0.05],
  )
  prism(structure, block, -0.3, BODY_HEIGHT - ENTABLATURE_HEIGHT, OCHRE, OCHRE)
  prism(
    structure,
    subFrame(block, [0, 0], [FRONTISPIECE_HALF_LENGTH + 0.04, block.halfWidth + 0.04]),
    BODY_HEIGHT - ENTABLATURE_HEIGHT,
    BODY_HEIGHT,
    STONE,
    STONE,
  )
  const pedimentFrame = subFrame(face.frame, [0, 0], [FRONTISPIECE_HALF_LENGTH, face.frame.halfWidth])
  addPedimentSlab(structure, pedimentFrame, face.side, {
    halfWidth: FRONTISPIECE_HALF_LENGTH + PEDIMENT_OVERHANG,
    baseHeight: BODY_HEIGHT,
    rise: PEDIMENT_RISE,
    depth: FRONTISPIECE_DEPTH + 0.04,
    faceColor: TYMPANUM,
    edgeColor: STONE,
  })
  addTympanumCartouche(details, face)
  FRONTISPIECE_PILASTERS.forEach((along) => addPilaster(details, face, along, FRONTISPIECE_DEPTH, BODY_HEIGHT - ENTABLATURE_HEIGHT))
  if (hasPortal) {
    addWindowAt(details, face, 0, FRONTISPIECE_DEPTH, PORTAL_DOOR, DOOR_COLORS)
    addWindowAt(details, face, 0, FRONTISPIECE_DEPTH, UPPER_PORTAL_WINDOW)
    return
  }
  addWindowAt(details, face, 0, FRONTISPIECE_DEPTH, TALL_WINDOW)
}

function addTympanumCartouche(details: TriangleSoup, face: Face) {
  const wall = localWallSurface(facePoint(face, 0, FRONTISPIECE_DEPTH + 0.04), facingOf(face), 1)
  wallPanel(details, wall, 0.5, 0.34, BODY_HEIGHT + 0.18, 0.3, 0.015, STONE)
  wallPanel(details, wall, 0.5, 0.22, BODY_HEIGHT + 0.22, 0.22, 0.03, GILT)
}

function addLongFace(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame, side: -1 | 1) {
  const face: Face = { frame: bodyFrame, side }
  for (const sign of [-1, 1]) {
    addWindowAt(details, face, sign * BAY_WINDOW_ALONG, 0, TALL_WINDOW)
    addPilaster(details, face, sign * (bodyFrame.halfLength - TOWER_HALF_SIZE * 2), 0, BODY_HEIGHT - ENTABLATURE_HEIGHT)
  }
  addFrontispiece(structure, details, face, side === -1)
}

function addEndFace(details: TriangleSoup, bodyFrame: OrientedFrame, side: -1 | 1) {
  const face: Face = { frame: faceFrame(bodyFrame, false), side }
  addWindowAt(details, face, 0, 0, END_WINDOW)
  for (const sign of [-1, 1]) addPilaster(details, face, sign * END_PILASTER_ACROSS, 0, BODY_HEIGHT - ENTABLATURE_HEIGHT)
}

export function addFacades(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame) {
  for (const side of [-1, 1] as const) {
    addLongFace(structure, details, bodyFrame, side)
    addEndFace(details, bodyFrame, side)
  }
}

export function addEntablature(structure: TriangleSoup, bodyFrame: OrientedFrame) {
  const frieze = subFrame(bodyFrame, [0, 0], [bodyFrame.halfLength + 0.02, bodyFrame.halfWidth + 0.02])
  const cornice = subFrame(bodyFrame, [0, 0], [bodyFrame.halfLength + 0.09, bodyFrame.halfWidth + 0.09])
  prism(structure, frieze, BODY_HEIGHT - ENTABLATURE_HEIGHT, BODY_HEIGHT - 0.12, STONE, STONE)
  prism(structure, cornice, BODY_HEIGHT - 0.12, BODY_HEIGHT, STONE, STONE, true)
}
