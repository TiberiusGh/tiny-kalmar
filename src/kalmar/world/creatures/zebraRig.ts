import { Color } from 'three'
import { legRing, wrappingStripe, type BodyEllipsoid } from './coatStripes'
import { blob, limb, memoized, mergedPart, type Triple } from './creatureParts'
import { createQuadrupedRig, type QuadrupedSpec } from './quadrupedRig'

const COLORS = {
  coat: new Color('#f6f3ea'),
  coatShade: new Color('#e8e3d4'),
  stripe: new Color('#1d1815'),
  muzzle: new Color('#3a312c'),
  eye: new Color('#17110f'),
}

const BODY_ELLIPSOIDS: BodyEllipsoid[] = [
  { radii: [0.56, 0.26, 0.2], centre: [0, 0.8, 0] },
  { radii: [0.27, 0.28, 0.2], centre: [0.36, 0.82, 0] },
  { radii: [0.29, 0.27, 0.21], centre: [-0.38, 0.82, 0] },
]
const STRIPE_POSITIONS = Array.from({ length: 14 }, (_, index) => -0.6 + index * 0.092)
const STRIPE_ARC_ANGLES = [0.2, 0.62, 1.04, 1.46, 1.88]
const LEG_LENGTH = 0.56
const LEG_TOP_RADIUS = 0.07
const LEG_BOTTOM_RADIUS = 0.04
const LEG_STRIPE_DEPTHS = [0.07, 0.14, 0.21, 0.28, 0.35, 0.42]
const NECK_TILT = 0.55
const NECK_DIRECTION: Triple = [Math.cos(NECK_TILT), Math.sin(NECK_TILT), 0]
const NECK_UP: Triple = [-Math.sin(NECK_TILT), Math.cos(NECK_TILT), 0]
const NECK_CENTRE: Triple = [0.2, 0.15, 0]
const MANE_OFFSETS = [-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3]
const HEAD_TILT = -0.3
const HEAD_DIRECTION: Triple = [Math.cos(HEAD_TILT), Math.sin(HEAD_TILT), 0]
const HEAD_CENTRE: Triple = [0.62, 0.4, 0]
const FACE_BANDS = [-0.1, 0, 0.1]
const SIDES = [-1, 1]

function neckPoint(alongNeck: number, aboveNeck: number): Triple {
  return [NECK_CENTRE[0] + NECK_DIRECTION[0] * alongNeck + NECK_UP[0] * aboveNeck, NECK_CENTRE[1] + NECK_DIRECTION[1] * alongNeck + NECK_UP[1] * aboveNeck, 0]
}

function uprightMane() {
  return MANE_OFFSETS.map((offset, index) => blob(index % 2 === 0 ? COLORS.stripe : COLORS.coat, [0.02, 0.065, 0.022], neckPoint(offset, 0.12), [0, 0, 0.15]))
}

function neckStripes() {
  return [-0.22, -0.08, 0.06, 0.2].map((offset) => blob(COLORS.stripe, [0.016, 0.152, 0.118], neckPoint(offset, 0), [0, 0, NECK_TILT - 0.25]))
}

function faceBands() {
  return FACE_BANDS.map((offset) =>
    blob(COLORS.stripe, [0.016, 0.092, 0.082], [HEAD_CENTRE[0] + HEAD_DIRECTION[0] * offset, HEAD_CENTRE[1] + HEAD_DIRECTION[1] * offset + 0.02, 0], [0, 0, HEAD_TILT]),
  )
}

function earsAndEyes() {
  return SIDES.flatMap((side) => [
    blob(COLORS.coat, [0.03, 0.075, 0.025], [0.5, 0.52, side * 0.065], [0, 0, 0.2]),
    blob(COLORS.stripe, [0.022, 0.045, 0.02], [0.495, 0.545, side * 0.068], [0, 0, 0.2]),
    blob(COLORS.eye, [0.015, 0.015, 0.015], [0.64, 0.44, side * 0.075]),
    blob(COLORS.muzzle, [0.012, 0.02, 0.008], [0.8, 0.345, side * 0.045]),
  ])
}

const spec = memoized((): QuadrupedSpec => ({
  body: mergedPart([
    blob(COLORS.coat, BODY_ELLIPSOIDS[0].radii, BODY_ELLIPSOIDS[0].centre),
    blob(COLORS.coat, BODY_ELLIPSOIDS[1].radii, BODY_ELLIPSOIDS[1].centre),
    blob(COLORS.coatShade, BODY_ELLIPSOIDS[2].radii, BODY_ELLIPSOIDS[2].centre),
    ...STRIPE_POSITIONS.flatMap((along) => wrappingStripe(BODY_ELLIPSOIDS, { color: COLORS.stripe, along, thickness: 0.02, halfLength: 0.08, arcAngles: STRIPE_ARC_ANGLES })),
  ]),
  head: mergedPart([
    blob(COLORS.coat, [0.31, 0.15, 0.115], NECK_CENTRE, [0, 0, NECK_TILT]),
    blob(COLORS.coat, [0.1, 0.11, 0.09], [0.52, 0.42, 0], [0, 0, HEAD_TILT]),
    blob(COLORS.coat, [0.2, 0.085, 0.075], HEAD_CENTRE, [0, 0, HEAD_TILT]),
    blob(COLORS.muzzle, [0.075, 0.065, 0.068], [0.78, 0.335, 0], [0, 0, HEAD_TILT]),
    blob(COLORS.stripe, [0.03, 0.04, 0.03], [0.55, 0.55, 0], [0, 0, 0.3]),
    ...neckStripes(),
    ...uprightMane(),
    ...faceBands(),
    ...earsAndEyes(),
  ]),
  tail: mergedPart([
    limb(COLORS.coat, 0.03, 0.022, 0.34, [-0.02, 0, 0], [0, 0, 0.18]),
    blob(COLORS.stripe, [0.045, 0.12, 0.045], [-0.1, -0.4, 0], [0, 0, 0.18]),
    blob(COLORS.stripe, [0.035, 0.08, 0.035], [-0.115, -0.5, 0], [0, 0, 0.18]),
  ]),
  leg: mergedPart([
    limb(COLORS.coat, LEG_TOP_RADIUS, LEG_BOTTOM_RADIUS, LEG_LENGTH),
    blob(COLORS.coat, [0.085, 0.12, 0.075], [0, -0.1, 0]),
    ...LEG_STRIPE_DEPTHS.map((depth) => legRing(COLORS.stripe, LEG_TOP_RADIUS, LEG_BOTTOM_RADIUS, LEG_LENGTH, depth, 0.032)),
    blob(COLORS.stripe, [0.05, 0.04, 0.045], [0.01, -0.54, 0]),
  ]),
  hipHeight: 0.57,
  frontHipAlong: 0.36,
  rearHipAlong: -0.38,
  hipAcross: 0.13,
  neckPivot: [0.5, 0.95, 0],
  loweredNeckShift: [0.05, -0.1],
  loweringAngle: 1.45,
  walkingHeadPitch: -0.1,
  tailPivot: [-0.64, 0.92, 0],
  tailSwish: { amplitude: 0.3, speed: 1.8 },
  swingAmplitude: 0.45,
  strideRadiansPerUnit: 7,
  modelScale: 0.8,
}))

export function createZebraRig() {
  return createQuadrupedRig(spec())
}
