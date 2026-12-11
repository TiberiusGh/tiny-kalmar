import { asEntity } from './sceneEntities'
import { Color } from 'three'
import { lathe } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { addDiscPad, addPad } from './decor'
import { beam, box, localSpace, loft, polygonBoard, rod, rodPath, scaledOutline, segmentSpace, type LocalSpace } from './propShapes'
import { frameAt } from './decor'
import { recordSolid } from './solidFootprints'

const BIN_BODY = new Color('#3e6b4f')
const BIN_LID = new Color('#2f5240')
const BIN_LID_TOP = new Color('#35604a')
const BIN_LINER = new Color('#26292e')
const BIN_LABEL = new Color('#f2c14e')
const BIN_SIDES = 10
const BIN_RIB_COUNT = 8
const BOLLARD_SIDES = 8
const BOLLARD_BODY = new Color('#4a4f57')
const BOLLARD_BAND = new Color('#f4f1e8')
const MANHOLE_RIM = new Color('#6d7178')
const MANHOLE_COVER = new Color('#4a4d53')
const CROSSING_STRIPE = new Color('#f4f1e8')
const WIRE_COLOR = new Color('#2b2d33')
const POLE_WOOD = new Color('#7a5a40')
const POLE_WOOD_DARK = new Color('#5e4431')
const POLE_TAG = new Color('#e3dccb')
const INSULATOR = new Color('#f4f1e8')
const LAMP_DOOR = new Color('#4d5963')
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

function addBinRibs(structure: TriangleSoup, point: UnitPoint) {
  const space = localSpace(point, 0)
  for (let rib = 0; rib < BIN_RIB_COUNT; rib++) {
    const angle = ((rib + 0.5) / BIN_RIB_COUNT) * Math.PI * 2
    const ribAt = (radius: number, height: number) => space.position(Math.cos(angle) * radius, Math.sin(angle) * radius, height)
    rod(structure, ribAt(0.128, 0.07), ribAt(0.152, 0.38), 0.01, BIN_LID, 3)
  }
}

export function addBin(structure: TriangleSoup, point: UnitPoint) {
  asEntity('bin', () => {
    recordSolid('bin', frameAt(point, 0.15, 0.15))
    lathe(
      structure,
      point,
      [
        { radius: 0.13, height: 0 },
        { radius: 0.13, height: 0.05 },
        { radius: 0.12, height: 0.06 },
        { radius: 0.15, height: 0.4 },
      ],
      BIN_SIDES,
      BIN_BODY,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.125, height: 0.15 },
        { radius: 0.13, height: 0.19 },
      ],
      BIN_SIDES,
      BIN_LID,
    )
    addBinRibs(structure, point)
    lathe(
      structure,
      point,
      [
        { radius: 0.16, height: 0.38 },
        { radius: 0.16, height: 0.42 },
        { radius: 0.14, height: 0.42 },
        { radius: 0.14, height: 0.44 },
      ],
      BIN_SIDES,
      BIN_LID,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.14, height: 0.44 },
        { radius: 0.145, height: 0.46 },
        { radius: 0.13, height: 0.46 },
        { radius: 0.13, height: 0.44 },
      ],
      BIN_SIDES,
      BIN_LINER,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.135, height: 0.44 },
        { radius: 0.11, height: 0.5 },
        { radius: 0.05, height: 0.535 },
        { radius: 0.03, height: 0.535 },
        { radius: 0.03, height: 0.56 },
        { radius: 0, height: 0.565 },
      ],
      BIN_SIDES,
      BIN_LID_TOP,
    )
    const space = localSpace(point, 0)
    box(structure, space, { along: 0.145, across: 0, halfLength: 0.008, halfWidth: 0.045, bottom: 0.25, top: 0.32 }, BIN_LABEL)
  })
}

export function addBollard(structure: TriangleSoup, point: UnitPoint) {
  asEntity('bollard', () => {
    recordSolid('bollard', frameAt(point, 0.07, 0.07))
    lathe(
      structure,
      point,
      [
        { radius: 0.075, height: 0 },
        { radius: 0.075, height: 0.03 },
        { radius: 0.06, height: 0.06 },
        { radius: 0.055, height: 0.3 },
      ],
      BOLLARD_SIDES,
      BOLLARD_BODY,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.058, height: 0.3 },
        { radius: 0.058, height: 0.35 },
      ],
      BOLLARD_SIDES,
      BOLLARD_BAND,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.055, height: 0.35 },
        { radius: 0.055, height: 0.37 },
        { radius: 0.068, height: 0.385 },
        { radius: 0.068, height: 0.4 },
        { radius: 0.05, height: 0.44 },
        { radius: 0.025, height: 0.46 },
        { radius: 0.025, height: 0.48 },
        { radius: 0, height: 0.49 },
      ],
      BOLLARD_SIDES,
      BOLLARD_BODY,
    )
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

function addCrossArm(structure: TriangleSoup, space: LocalSpace, height: number, halfLength: number) {
  box(structure, space, { along: 0, across: 0.07, halfLength, halfWidth: 0.03, bottom: height - 0.06, top: height }, POLE_WOOD_DARK)
  for (const side of [-1, 1]) {
    rod(structure, space.position(0, 0.065, height - 0.35), space.position(side * halfLength * 0.7, 0.065, height - 0.06), 0.012, WIRE_COLOR, 3)
    lathe(
      structure,
      space.point(side * (halfLength - 0.04), 0.07),
      [
        { radius: 0.02, height },
        { radius: 0.03, height: height + 0.03 },
        { radius: 0.02, height: height + 0.05 },
        { radius: 0.028, height: height + 0.07 },
        { radius: 0.012, height: height + 0.09 },
      ],
      5,
      INSULATOR,
    )
  }
}

function addUtilityPole(structure: TriangleSoup, point: UnitPoint) {
  asEntity('utilityPole', () => {
    recordSolid('utilityPole', frameAt(point, 0.08, 0.08))
    lathe(
      structure,
      point,
      [
        { radius: 0.07, height: 0 },
        { radius: 0.06, height: 1.2 },
        { radius: 0.05, height: POLE_WIRE_HEIGHT + 0.12 },
        { radius: 0.035, height: POLE_WIRE_HEIGHT + 0.16 },
      ],
      7,
      POLE_WOOD,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.075, height: 0 },
        { radius: 0.073, height: 0.25 },
      ],
      7,
      POLE_WOOD_DARK,
    )
    const space = localSpace(point, 0)
    addCrossArm(structure, space, POLE_WIRE_HEIGHT, 0.24)
    addCrossArm(structure, space, POLE_WIRE_HEIGHT - WIRE_LOWER_OFFSET, 0.18)
    for (let step = 0; step < 4; step++) {
      const height = 1.3 + step * 0.32
      const across = step % 2 === 0 ? 1 : -1
      rod(structure, space.position(0, across * 0.04, height), space.position(0, across * 0.1, height), 0.009, WIRE_COLOR, 3)
    }
    box(structure, space, { along: 0.06, across: 0, halfLength: 0.012, halfWidth: 0.035, bottom: 1.6, top: 1.7 }, POLE_TAG)
  })
}

function addStreetLuminaire(structure: TriangleSoup, space: LocalSpace) {
  const armPoints = [space.position(0, 0, 2.0), space.position(0.06, 0, 2.15), space.position(0.16, 0, 2.21), space.position(0.3, 0, 2.22)]
  rodPath(structure, armPoints, 0.022, LAMP_ARM, 5)
  const outline: [number, number][] = [
    [0.24, -0.06],
    [0.42, -0.05],
    [0.46, 0],
    [0.42, 0.05],
    [0.24, 0.06],
  ]
  polygonBoard(structure, space, outline, 2.14, 2.2, LAMP_ARM)
  polygonBoard(
    structure,
    space,
    scaledOutline(outline, 0.97, 0.75).map(([along, across]) => [along + 0.01, across]),
    2.12,
    2.14,
    LAMP_GLASS,
  )
  loft(structure, space, { outline, height: 2.2 }, { outline: scaledOutline(outline, 0.92, 0.6), height: 2.24 }, LAMP_ARM)
}

export function addPoleWithLamp(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  asEntity('lampPost', () => {
    recordSolid('lampPost', frameAt(point, 0.08, 0.08, headingDegrees))
    const space = localSpace(point, headingDegrees)
    lathe(
      structure,
      point,
      [
        { radius: 0.075, height: 0 },
        { radius: 0.075, height: 0.04 },
        { radius: 0.055, height: 0.08 },
        { radius: 0.05, height: 0.5 },
        { radius: 0.035, height: 2.02 },
      ],
      7,
      LAMP_ARM,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.058, height: 0.35 },
        { radius: 0.058, height: 0.5 },
        { radius: 0.05, height: 0.52 },
      ],
      7,
      LAMP_DOOR,
    )
    addStreetLuminaire(structure, space)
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

function addStreetWires(structure: TriangleSoup, polePoints: UnitPoint[]) {
  for (let index = 0; index < polePoints.length - 1; index++) {
    addWire(structure, polePoints[index], polePoints[index + 1], POLE_WIRE_HEIGHT)
    addWire(structure, polePoints[index], polePoints[index + 1], POLE_WIRE_HEIGHT - WIRE_LOWER_OFFSET)
  }
}

export function addPowerLine(structure: TriangleSoup, polePoints: UnitPoint[]) {
  asEntity('powerLine', () => {
    polePoints.forEach((point) => addUtilityPole(structure, point))
    addStreetWires(structure, polePoints)
  })
}
