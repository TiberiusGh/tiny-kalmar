import { asEntity } from './sceneEntities'
import { Color } from 'three'
import { lathe } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { addDiscPad, addPad } from './decor'
import { beam, box, localSpace, post, segmentSpace } from './propShapes'
import { frameAt } from './decor'
import { recordSolid } from './solidFootprints'

const BIN_BODY = new Color('#3e6b4f')
const BIN_LID = new Color('#2f5240')
const BOLLARD_BODY = new Color('#4a4f57')
const BOLLARD_BAND = new Color('#f4f1e8')
const MANHOLE_RIM = new Color('#6d7178')
const MANHOLE_COVER = new Color('#4a4d53')
const CROSSING_STRIPE = new Color('#f4f1e8')
const WIRE_COLOR = new Color('#2b2d33')
const POLE_WOOD = new Color('#7a5a40')
const LAMP_ARM = new Color('#3f4a52')
const LAMP_GLASS = new Color('#ffe9a8')
const GROUND_DECAL_LIFT = 0.068
const STRIPE_RAISE = 0.004
const STRIPE_HALF_WIDTH = 0.1
const STRIPE_PERIOD = 0.4
const WIRE_SEGMENTS = 5
const WIRE_HALF_THICKNESS = 0.012
const WIRE_MAXIMUM_SAG = 0.3
const WIRE_SAG_PER_LENGTH = 0.06
const WIRE_LOWER_OFFSET = 0.22
export const POLE_WIRE_HEIGHT = 3

export function addBin(structure: TriangleSoup, point: UnitPoint) {
  asEntity('bin', () => {
    recordSolid('bin', frameAt(point, 0.15, 0.15))
    lathe(structure, point, [{ radius: 0.12, height: 0 }, { radius: 0.15, height: 0.4 }], 8, BIN_BODY)
    lathe(structure, point, [{ radius: 0.17, height: 0.4 }, { radius: 0.17, height: 0.45 }, { radius: 0.1, height: 0.5 }, { radius: 0, height: 0.52 }], 8, BIN_LID)
  })
}

export function addBollard(structure: TriangleSoup, point: UnitPoint) {
  asEntity('bollard', () => {
    recordSolid('bollard', frameAt(point, 0.07, 0.07))
    lathe(structure, point, [{ radius: 0.07, height: 0 }, { radius: 0.07, height: 0.3 }], 6, BOLLARD_BODY)
    lathe(structure, point, [{ radius: 0.075, height: 0.3 }, { radius: 0.075, height: 0.36 }], 6, BOLLARD_BAND)
    lathe(structure, point, [{ radius: 0.07, height: 0.36 }, { radius: 0.07, height: 0.42 }, { radius: 0.04, height: 0.46 }, { radius: 0, height: 0.47 }], 6, BOLLARD_BODY)
  })
}

export function addManholeCover(details: TriangleSoup, point: UnitPoint) {
  addDiscPad(details, point, 0.27, GROUND_DECAL_LIFT, MANHOLE_RIM)
  addDiscPad(details, point, 0.21, GROUND_DECAL_LIFT + STRIPE_RAISE, MANHOLE_COVER)
}

export function addCrossing(details: TriangleSoup, start: UnitPoint, end: UnitPoint, halfWidth: number) {
  const { length, space } = segmentSpace(start, end)
  const stripeCount = Math.floor((halfWidth * 2 - STRIPE_HALF_WIDTH) / STRIPE_PERIOD) + 1
  const firstAcross = -((stripeCount - 1) * STRIPE_PERIOD) / 2
  for (let stripe = 0; stripe < stripeCount; stripe++) {
    const stripeFrame = space.frame(length / 2, firstAcross + stripe * STRIPE_PERIOD, length / 2, STRIPE_HALF_WIDTH)
    addPad(details, stripeFrame, GROUND_DECAL_LIFT + STRIPE_RAISE, CROSSING_STRIPE)
  }
}

export function addUtilityPole(structure: TriangleSoup, point: UnitPoint) {
  asEntity('utilityPole', () => {
    recordSolid('utilityPole', frameAt(point, 0.08, 0.08))
    post(structure, point, 0.06, 0, POLE_WIRE_HEIGHT + 0.1, POLE_WOOD)
    const space = localSpace(point, 0)
    box(structure, space, { along: 0, across: 0, halfLength: 0.2, halfWidth: 0.025, bottom: POLE_WIRE_HEIGHT - 0.05, top: POLE_WIRE_HEIGHT }, POLE_WOOD)
  })
}

export function addPoleWithLamp(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  asEntity('lampPost', () => {
    recordSolid('lampPost', frameAt(point, 0.08, 0.08, headingDegrees))
    const space = localSpace(point, headingDegrees)
    post(structure, point, 0.05, 0, 2.2, LAMP_ARM)
    box(structure, space, { along: 0.18, across: 0, halfLength: 0.2, halfWidth: 0.02, bottom: 2.16, top: 2.22 }, LAMP_ARM)
    box(structure, space, { along: 0.34, across: 0, halfLength: 0.08, halfWidth: 0.06, bottom: 2.04, top: 2.16 }, LAMP_GLASS, LAMP_ARM)
  })
}

function wirePoint(from: UnitPoint, to: UnitPoint, fraction: number, attachHeight: number, sag: number) {
  const space = localSpace(from, 0)
  const point: UnitPoint = [from[0] + (to[0] - from[0]) * fraction, from[1] + (to[1] - from[1]) * fraction]
  return space.position(point[0] - from[0], point[1] - from[1], attachHeight - sag * 4 * fraction * (1 - fraction))
}

function addWire(structure: TriangleSoup, from: UnitPoint, to: UnitPoint, attachHeight: number) {
  const span = Math.hypot(to[0] - from[0], to[1] - from[1])
  const sag = Math.min(WIRE_MAXIMUM_SAG, span * WIRE_SAG_PER_LENGTH)
  for (let segment = 0; segment < WIRE_SEGMENTS; segment++) {
    const segmentStart = wirePoint(from, to, segment / WIRE_SEGMENTS, attachHeight, sag)
    const segmentEnd = wirePoint(from, to, (segment + 1) / WIRE_SEGMENTS, attachHeight, sag)
    beam(structure, segmentStart, segmentEnd, WIRE_HALF_THICKNESS, WIRE_COLOR)
  }
}

export function addStreetWires(structure: TriangleSoup, polePoints: UnitPoint[]) {
  for (let index = 0; index < polePoints.length - 1; index++) {
    addWire(structure, polePoints[index], polePoints[index + 1], POLE_WIRE_HEIGHT)
    addWire(structure, polePoints[index], polePoints[index + 1], POLE_WIRE_HEIGHT - WIRE_LOWER_OFFSET)
  }
}
