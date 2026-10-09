import { lineToUnits, type UnitPoint } from '../sphericalGeometry'
import { kalmarWorld } from '../worldData'
import { orientedFrame, pointFromFrame, pointInFrame, type OrientedFrame } from './orientedFrame'

export const WING_THICKNESS = 1.2
export const HALL_THICKNESS = 2.3
export const RAMP_WIDTH = 1.2
export const RAMPART_HEIGHT = 1.6
const RAMP_RUN = 3.7
export const TOWER_RADIUS = 0.85
const OUTLINE_INSET = 0.1
const TOWER_OUTWARD_PUSH = 0.3
const GATE_REACH = 2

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

const BRIDGE_POINTS = kalmarWorld.roads.filter((road) => road.bridge).flatMap((road) => lineToUnits(road.points))

function distanceToNearestBridge(point: UnitPoint) {
  return Math.min(...BRIDGE_POINTS.map((bridgePoint) => Math.hypot(bridgePoint[0] - point[0], bridgePoint[1] - point[1])))
}

function farthestFromBridges(sides: Side[], outerCentreOf: (side: Side) => UnitPoint) {
  return sides.reduce((farthest, side) => (distanceToNearestBridge(outerCentreOf(side)) > distanceToNearestBridge(outerCentreOf(farthest)) ? side : farthest))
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
  const stripEdges = [wing.frame.halfWidth, wing.frame.halfWidth + RAMP_WIDTH].map((across) => pointInFrame(landing.frame, pointFromFrame(wing.frame, rampartAlong, across))[0])
  return { wing, groundAlong, rampartAlong, landingWing: landing, landingGap: [Math.min(...stripEdges), Math.max(...stripEdges)] }
}

function wingWithGate(frame: OrientedFrame, outerCentre: UnitPoint): CastleWing {
  return { frame, hasGate: distanceToNearestBridge(outerCentre) < GATE_REACH }
}

export function castleLayout(outline: UnitPoint[]): CastleLayout {
  const outlineFrame = orientedFrame(outline)
  const frame = { ...outlineFrame, halfLength: outlineFrame.halfLength - OUTLINE_INSET, halfWidth: outlineFrame.halfWidth - OUTLINE_INSET }
  const hallSide = farthestFromBridges(SIDES, (side) => pointFromFrame(frame, side * frame.halfLength, 0))
  const landingSide: Side = hallSide === 1 ? -1 : 1
  const rampSide = farthestFromBridges(SIDES, (side) => pointFromFrame(frame, 0, side * frame.halfWidth))
  const gateSide = rampSide === 1 ? -1 : 1
  const hall: CastleWing = { frame: shortWingFrame(frame, hallSide, HALL_THICKNESS), hasGate: false }
  const landing = wingWithGate(shortWingFrame(frame, landingSide, WING_THICKNESS), pointFromFrame(frame, landingSide * frame.halfLength, 0))
  const rampWing = wingWithGate(longWingFrame(frame, rampSide), pointFromFrame(frame, 0, rampSide * frame.halfWidth))
  const gateWing = wingWithGate(longWingFrame(frame, gateSide), pointFromFrame(frame, 0, gateSide * frame.halfWidth))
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
