import { Color } from 'three'
import { legRing, wrappingStripe, type BodyEllipsoid } from './coatStripes'
import { blob, limb, memoized, mergedPart } from './creatureParts'
import { createQuadrupedRig, type QuadrupedSpec } from './quadrupedRig'

const COLORS = {
  fur: new Color('#d9792b'),
  furShade: new Color('#c9691f'),
  belly: new Color('#f6efe0'),
  stripe: new Color('#1b1512'),
  nose: new Color('#d98a8a'),
  eye: new Color('#f2d04a'),
}

const BODY_ELLIPSOIDS: BodyEllipsoid[] = [
  { radii: [0.58, 0.22, 0.19], centre: [0, 0.44, 0] },
  { radii: [0.28, 0.25, 0.2], centre: [0.34, 0.45, 0] },
  { radii: [0.28, 0.23, 0.2], centre: [-0.32, 0.44, 0] },
]
const STRIPE_POSITIONS = [-0.5, -0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5]
const STRIPE_ARC_ANGLES = [0.15, 0.6, 1.0, 1.35]
const LEG_LENGTH = 0.36
const LEG_TOP_RADIUS = 0.085
const LEG_BOTTOM_RADIUS = 0.06
const LEG_STRIPE_DEPTHS = [0.08, 0.16, 0.24]
const TAIL_SEGMENT_COUNT = 9

function stripedBack() {
  return STRIPE_POSITIONS.flatMap((along, index) =>
    wrappingStripe(BODY_ELLIPSOIDS, { color: COLORS.stripe, along, thickness: index % 2 === 0 ? 0.026 : 0.018, halfLength: 0.11, arcAngles: STRIPE_ARC_ANGLES }),
  )
}

function tailSegments() {
  return Array.from({ length: TAIL_SEGMENT_COUNT }, (_, index) => {
    const isBlackRing = index % 2 === 1 || index === TAIL_SEGMENT_COUNT - 1
    const lift = index < 4 ? -0.03 * index : -0.12 + 0.06 * (index - 3)
    return blob(isBlackRing ? COLORS.stripe : COLORS.fur, [0.07, 0.045, 0.045], [-0.06 - 0.085 * index, lift, 0])
  })
}

function headParts() {
  const sides = [-1, 1]
  return [
    blob(COLORS.fur, [0.17, 0.16, 0.16], [0.02, 0.02, 0]),
    blob(COLORS.belly, [0.11, 0.08, 0.1], [0.2, -0.03, 0]),
    blob(COLORS.belly, [0.09, 0.04, 0.07], [0.19, -0.1, 0]),
    blob(COLORS.nose, [0.03, 0.025, 0.04], [0.3, 0.0, 0]),
    blob(COLORS.stripe, [0.02, 0.012, 0.03], [0.285, -0.075, 0]),
    ...sides.flatMap((side) => [
      blob(COLORS.belly, [0.1, 0.08, 0.05], [0.06, -0.07, side * 0.14]),
      blob(COLORS.fur, [0.05, 0.055, 0.03], [-0.04, 0.17, side * 0.11]),
      blob(COLORS.stripe, [0.035, 0.045, 0.015], [-0.065, 0.165, side * 0.115]),
      blob(COLORS.eye, [0.018, 0.018, 0.018], [0.15, 0.065, side * 0.105]),
      blob(COLORS.stripe, [0.01, 0.014, 0.014], [0.168, 0.065, side * 0.108]),
      blob(COLORS.stripe, [0.012, 0.05, 0.02], [0.13, 0.12, side * 0.05]),
      blob(COLORS.stripe, [0.014, 0.04, 0.016], [0.02, 0.17, side * 0.06]),
      blob(COLORS.stripe, [0.05, 0.01, 0.012], [0.07, 0.0, side * 0.16], [0, 0, 0.3]),
      blob(COLORS.stripe, [0.045, 0.01, 0.012], [0.07, -0.05, side * 0.16], [0, 0, -0.3]),
    ]),
  ]
}

const spec = memoized((): QuadrupedSpec => ({
  body: mergedPart([
    blob(COLORS.fur, BODY_ELLIPSOIDS[0].radii, BODY_ELLIPSOIDS[0].centre),
    blob(COLORS.fur, BODY_ELLIPSOIDS[1].radii, BODY_ELLIPSOIDS[1].centre),
    blob(COLORS.furShade, BODY_ELLIPSOIDS[2].radii, BODY_ELLIPSOIDS[2].centre),
    blob(COLORS.belly, [0.42, 0.09, 0.15], [0, 0.31, 0]),
    ...stripedBack(),
  ]),
  head: mergedPart(headParts()),
  tail: mergedPart(tailSegments()),
  leg: mergedPart([
    limb(COLORS.fur, LEG_TOP_RADIUS, LEG_BOTTOM_RADIUS, LEG_LENGTH),
    blob(COLORS.fur, [0.11, 0.14, 0.09], [0, -0.07, 0]),
    ...LEG_STRIPE_DEPTHS.map((depth) => legRing(COLORS.stripe, LEG_TOP_RADIUS, LEG_BOTTOM_RADIUS, LEG_LENGTH, depth, 0.03)),
    blob(COLORS.belly, [0.095, 0.04, 0.07], [0.03, -0.35, 0]),
  ]),
  hipHeight: 0.36,
  frontHipAlong: 0.36,
  rearHipAlong: -0.34,
  hipAcross: 0.13,
  neckPivot: [0.5, 0.5, 0],
  loweredNeckShift: [0.02, -0.04],
  loweringAngle: 0.7,
  walkingHeadPitch: -0.3,
  tailPivot: [-0.56, 0.5, 0],
  tailSwish: { amplitude: 0.35, speed: 1.6 },
  seat: { bodyPitch: 0.1, bodyDrop: 0.2, frontLegAngle: 1.45, rearLegAngle: 1.5 },
  swingAmplitude: 0.5,
  strideRadiansPerUnit: 9,
  modelScale: 0.85,
}))

export function createTigerRig() {
  return createQuadrupedRig(spec())
}
