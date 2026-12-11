import type { UnitPoint } from '../sphericalGeometry'
import { orientedFrame, pointFromFrame, pointInFrame, type OrientedFrame } from './orientedFrame'

export const WING_THICKNESS = 1
export const HALL_THICKNESS = 2
export const RAMP_WIDTH = 1
export const RAMPART_HEIGHT = 1.6
const RAMP_RUN = 3.4
export const TOWER_RADIUS = 0.7
const OUTLINE_INSET = 0.1
const TOWER_OUTWARD_PUSH = 0.1
const GATE_REACH = 1.5

export interface CastleWing {
  frame: OrientedFrame
  hasGate: boolean
}

export interface CastleRamp {
  wing: CastleWing
  groundAlong: number
  rampartAlong: number
  landingWing: CastleWing
  landingGap: [number, number]
}

export interface CastleOrientation {
  gatePoint: UnitPoint
  hallPoint: UnitPoint
}

export interface CastleLayout {
  frame: OrientedFrame
  courtyard: OrientedFrame
  rampartWings: CastleWing[]
  hall: CastleWing
  ramp: CastleRamp
  towerCentres: UnitPoint[]
}

type Side = -1 | 1

const SIDES: Side[] = [-1, 1]

function scaled(axis: UnitPoint, factor: number): UnitPoint {
  return [axis[0] * factor, axis[1] * factor]
}

function wingFrame(centre: UnitPoint, inward: UnitPoint, halfLength: number, halfThickness: number): OrientedFrame {
  return { centre, alongAxis: [inward[1], -inward[0]], acrossAxis: inward, halfLength, halfWidth: halfThickness }
}

function longWingFrame(frame: OrientedFrame, side: Side): OrientedFrame {
  const centre = pointFromFrame(frame, 0, side * (frame.halfWidth - WING_THICKNESS / 2))
  return wingFrame(centre, scaled(frame.acrossAxis, -side), frame.halfLength, WING_THICKNESS / 2)
}

function shortWingFrame(frame: OrientedFrame, side: Side, thickness: number): OrientedFrame {
  const centre = pointFromFrame(frame, side * (frame.halfLength - thickness / 2), 0)
  return wingFrame(centre, scaled(frame.alongAxis, -side), frame.halfWidth - WING_THICKNESS, thickness / 2)
}

function distanceBetween(first: UnitPoint, second: UnitPoint) {
  return Math.hypot(first[0] - second[0], first[1] - second[1])
}

function nearestTo(target: UnitPoint, sides: Side[], outerCentreOf: (side: Side) => UnitPoint) {
  return sides.reduce((nearest, side) => (distanceBetween(outerCentreOf(side), target) < distanceBetween(outerCentreOf(nearest), target) ? side : nearest))
}

function farthestFrom(target: UnitPoint, sides: Side[], outerCentreOf: (side: Side) => UnitPoint) {
  return sides.reduce((farthest, side) => (distanceBetween(outerCentreOf(side), target) > distanceBetween(outerCentreOf(farthest), target) ? side : farthest))
}

function shortWingThickness(side: Side, hallSide: Side) {
  return side === hallSide ? HALL_THICKNESS : WING_THICKNESS
}

function courtyardFrame(frame: OrientedFrame, hallSide: Side): OrientedFrame {
  const alongStart = -frame.halfLength + shortWingThickness(-1, hallSide)
  const alongEnd = frame.halfLength - shortWingThickness(1, hallSide)
  return {
    ...frame,
    centre: pointFromFrame(frame, (alongStart + alongEnd) / 2, 0),
    halfLength: (alongEnd - alongStart) / 2,
    halfWidth: frame.halfWidth - WING_THICKNESS,
  }
}

function innerFaceAlong(rampFrame: OrientedFrame, shortFrame: OrientedFrame) {
  return pointInFrame(rampFrame, pointFromFrame(shortFrame, 0, shortFrame.halfWidth))[0]
}

function rampBetween(wing: CastleWing, hall: CastleWing, landing: CastleWing): CastleRamp {
  const rampartAlong = innerFaceAlong(wing.frame, landing.frame)
  const climbDirection = Math.sign(rampartAlong - innerFaceAlong(wing.frame, hall.frame))
  const groundAlong = rampartAlong - climbDirection * RAMP_RUN
  const stripEdges = [wing.frame.halfWidth, wing.frame.halfWidth + RAMP_WIDTH].map(
    (across) => pointInFrame(landing.frame, pointFromFrame(wing.frame, rampartAlong, across))[0],
  )
  return { wing, groundAlong, rampartAlong, landingWing: landing, landingGap: [Math.min(...stripEdges), Math.max(...stripEdges)] }
}

function wingWithGate(frame: OrientedFrame, outerCentre: UnitPoint, gatePoint: UnitPoint): CastleWing {
  return { frame, hasGate: distanceBetween(outerCentre, gatePoint) < GATE_REACH }
}

export function castleLayout(outline: UnitPoint[], orientation: CastleOrientation): CastleLayout {
  const outlineFrame = orientedFrame(outline)
  const frame = { ...outlineFrame, halfLength: outlineFrame.halfLength - OUTLINE_INSET, halfWidth: outlineFrame.halfWidth - OUTLINE_INSET }
  const { gatePoint, hallPoint } = orientation
  const shortEndCentre = (side: Side) => pointFromFrame(frame, side * frame.halfLength, 0)
  const longSideCentre = (side: Side) => pointFromFrame(frame, 0, side * frame.halfWidth)
  const hallSide = nearestTo(hallPoint, SIDES, shortEndCentre)
  const landingSide: Side = hallSide === 1 ? -1 : 1
  const rampSide = farthestFrom(gatePoint, SIDES, longSideCentre)
  const gateSide = rampSide === 1 ? -1 : 1
  const hall: CastleWing = { frame: shortWingFrame(frame, hallSide, HALL_THICKNESS), hasGate: false }
  const landing = wingWithGate(shortWingFrame(frame, landingSide, WING_THICKNESS), shortEndCentre(landingSide), gatePoint)
  const rampWing = wingWithGate(longWingFrame(frame, rampSide), longSideCentre(rampSide), gatePoint)
  const gateWing = wingWithGate(longWingFrame(frame, gateSide), longSideCentre(gateSide), gatePoint)
  const towerCentres = SIDES.flatMap((alongSide) =>
    SIDES.map((acrossSide) => pointFromFrame(frame, alongSide * (frame.halfLength + TOWER_OUTWARD_PUSH), acrossSide * (frame.halfWidth + TOWER_OUTWARD_PUSH))),
  )
  return {
    frame,
    courtyard: courtyardFrame(frame, hallSide),
    rampartWings: [landing, rampWing, gateWing],
    hall,
    ramp: rampBetween(rampWing, hall, landing),
    towerCentres,
  }
}
