import { Color } from 'three'
import { addWindowRow, type WindowRow } from './facade'
import { block, type Range } from './castleBlocks'
import { RAMP_WIDTH, RAMPART_HEIGHT, WING_THICKNESS, type CastleLayout, type CastleRamp, type CastleWing } from './castleLayout'
import { pointFromFrame, pointInFrame, type OrientedFrame } from './orientedFrame'
import { surfacePoint } from './primitives'
import type { TriangleSoup } from './triangleSoup'

export const GATE_HALF_WIDTH = 0.75
export const WALL_COLOR = new Color('#d09f73')
export const WALKWAY_COLOR = new Color('#c69c74')
const MERLON_COLOR = new Color('#8a8478')
const RAMP_COLOR = new Color('#b9a98a')
const RAMP_SIDE_COLOR = new Color('#b8ac90')
const RAMP_STRIPE_COLOR = new Color('#b9ad92')
const SINK_DEPTH = 0.3
const GATE_HEIGHT = 1.3
const MERLON_LENGTH = 0.4
const MERLON_THICKNESS = 0.16
const MERLON_HEIGHT = 0.36
const MERLON_SPACING = 0.72
const SLIT_MARGIN = 0.15
const OUTER_SLIT_ROW: WindowRow = { bottomHeight: 0.85, width: 0.1, height: 0.32, spacing: 0.7 }
const INNER_WINDOW_ROW: WindowRow = { bottomHeight: 0.55, width: 0.2, height: 0.34, spacing: 0.9 }
const RAMP_STRIPE_SPACING = 0.5
const RAMP_STRIPE_DEPTH = 0.07
const RAMP_STRIPE_LIFT = 0.015

function wingBody(structure: TriangleSoup, wing: CastleWing) {
  const { frame } = wing
  const acrossRange: Range = [-frame.halfWidth, frame.halfWidth]
  if (!wing.hasGate) return block(structure, frame, [-frame.halfLength, frame.halfLength], acrossRange, [-SINK_DEPTH, RAMPART_HEIGHT], WALL_COLOR, WALKWAY_COLOR)
  block(structure, frame, [-frame.halfLength, -GATE_HALF_WIDTH], acrossRange, [-SINK_DEPTH, RAMPART_HEIGHT], WALL_COLOR, WALKWAY_COLOR)
  block(structure, frame, [GATE_HALF_WIDTH, frame.halfLength], acrossRange, [-SINK_DEPTH, RAMPART_HEIGHT], WALL_COLOR, WALKWAY_COLOR)
  block(structure, frame, [-GATE_HALF_WIDTH, GATE_HALF_WIDTH], acrossRange, [GATE_HEIGHT, RAMPART_HEIGHT], WALL_COLOR, WALKWAY_COLOR)
}

function merlonRow(structure: TriangleSoup, frame: OrientedFrame, across: number, skippedRange: Range | null) {
  const count = Math.floor((frame.halfLength * 2) / MERLON_SPACING)
  for (let index = 0; index < count; index++) {
    const along = -frame.halfLength + (index + 0.5) * MERLON_SPACING + (frame.halfLength * 2 - count * MERLON_SPACING) / 2
    const isSkipped = skippedRange !== null && along + MERLON_LENGTH / 2 > skippedRange[0] && along - MERLON_LENGTH / 2 < skippedRange[1]
    if (isSkipped) continue
    block(structure, frame, [along - MERLON_LENGTH / 2, along + MERLON_LENGTH / 2], [across - MERLON_THICKNESS / 2, across + MERLON_THICKNESS / 2], [RAMPART_HEIGHT, RAMPART_HEIGHT + MERLON_HEIGHT], MERLON_COLOR, WALKWAY_COLOR)
  }
}

function faceSegments(wing: CastleWing): Range[] {
  const { halfLength } = wing.frame
  if (!wing.hasGate) return [[-halfLength, halfLength]]
  const edge = GATE_HALF_WIDTH + SLIT_MARGIN
  return [[-halfLength, -edge], [edge, halfLength]]
}

function outerSlits(details: TriangleSoup, wing: CastleWing) {
  const { frame } = wing
  for (const [start, end] of faceSegments(wing)) {
    addWindowRow(details, pointFromFrame(frame, start, -frame.halfWidth), pointFromFrame(frame, end, -frame.halfWidth), OUTER_SLIT_ROW)
  }
}

function innerWindows(details: TriangleSoup, wing: CastleWing) {
  const { frame } = wing
  for (const [start, end] of faceSegments(wing)) {
    addWindowRow(details, pointFromFrame(frame, end, frame.halfWidth), pointFromFrame(frame, start, frame.halfWidth), INNER_WINDOW_ROW)
  }
}

function innerParapetGap(layout: CastleLayout, wing: CastleWing): Range {
  if (wing === layout.ramp.landingWing) return layout.ramp.landingGap
  const { halfLength } = wing.frame
  const landingSide = Math.sign(pointInFrame(wing.frame, layout.ramp.landingWing.frame.centre)[0])
  if (landingSide > 0) return [halfLength - WING_THICKNESS, halfLength]
  return [-halfLength, -halfLength + WING_THICKNESS]
}

export function addRampartWing(structure: TriangleSoup, details: TriangleSoup, layout: CastleLayout, wing: CastleWing) {
  const { frame } = wing
  const edgeAcross = frame.halfWidth - MERLON_THICKNESS / 2
  const isRampWing = wing === layout.ramp.wing
  wingBody(structure, wing)
  merlonRow(structure, frame, -edgeAcross, null)
  merlonRow(structure, frame, edgeAcross, innerParapetGap(layout, wing))
  outerSlits(details, wing)
  if (!isRampWing) innerWindows(details, wing)
}

function rampHeightAt(ramp: CastleRamp, along: number) {
  return (RAMPART_HEIGHT * (along - ramp.groundAlong)) / (ramp.rampartAlong - ramp.groundAlong)
}

function rampPoint(ramp: CastleRamp, along: number, across: number, lift = 0) {
  return surfacePoint(pointFromFrame(ramp.wing.frame, along, across), rampHeightAt(ramp, along) + lift)
}

function rampStripes(details: TriangleSoup, ramp: CastleRamp) {
  const wallFace = ramp.wing.frame.halfWidth
  const direction = Math.sign(ramp.rampartAlong - ramp.groundAlong)
  const stripeCount = Math.floor(Math.abs(ramp.rampartAlong - ramp.groundAlong) / RAMP_STRIPE_SPACING)
  for (let stripe = 1; stripe < stripeCount; stripe++) {
    const start = ramp.groundAlong + direction * stripe * RAMP_STRIPE_SPACING
    const end = start + direction * RAMP_STRIPE_DEPTH
    details.addQuad(
      rampPoint(ramp, start, wallFace, RAMP_STRIPE_LIFT),
      rampPoint(ramp, end, wallFace, RAMP_STRIPE_LIFT),
      rampPoint(ramp, end, wallFace + RAMP_WIDTH, RAMP_STRIPE_LIFT),
      rampPoint(ramp, start, wallFace + RAMP_WIDTH, RAMP_STRIPE_LIFT),
      RAMP_STRIPE_COLOR,
    )
  }
}

export function addRamp(structure: TriangleSoup, details: TriangleSoup, ramp: CastleRamp) {
  const wallFace = ramp.wing.frame.halfWidth
  const openEdge = wallFace + RAMP_WIDTH
  const wallGround = rampPoint(ramp, ramp.groundAlong, wallFace)
  const wallTop = rampPoint(ramp, ramp.rampartAlong, wallFace)
  const edgeGround = rampPoint(ramp, ramp.groundAlong, openEdge)
  const edgeTop = rampPoint(ramp, ramp.rampartAlong, openEdge)
  const edgeFoot = surfacePoint(pointFromFrame(ramp.wing.frame, ramp.rampartAlong, openEdge), 0)
  const outward = rampPoint(ramp, ramp.rampartAlong, openEdge + 0.1).sub(edgeTop)
  structure.addOutwardTriangle(wallGround, edgeGround, edgeTop, RAMP_COLOR)
  structure.addOutwardTriangle(wallGround, edgeTop, wallTop, RAMP_COLOR)
  structure.addFacingTriangle(edgeGround, edgeFoot, edgeTop, outward, RAMP_SIDE_COLOR)
  rampStripes(details, ramp)
}
