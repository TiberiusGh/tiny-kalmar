import { Color } from 'three'
import { blob, crossSectionDisc, limb, memoized, mergedPart, type Triple } from './creatureParts'
import { createQuadrupedRig, type QuadrupedSpec } from './quadrupedRig'

const TIGER_COLORS = {
  fur: new Color('#e88a2c'),
  furShade: new Color('#d6761f'),
  belly: new Color('#f6efe0'),
  stripe: new Color('#2a2420'),
  nose: new Color('#d98a8a'),
  eye: new Color('#f2d04a'),
}

const ZEBRA_COLORS = {
  coat: new Color('#f4f1e8'),
  coatShade: new Color('#e6e1d3'),
  stripe: new Color('#26211e'),
  muzzle: new Color('#3a312c'),
  eye: new Color('#17110f'),
}

const TIGER_BODY_RADII: Triple = [0.42, 0.2, 0.19]
const TIGER_BODY_CENTRE: Triple = [0, 0.5, 0]
const TIGER_STRIPE_POSITIONS = [-0.32, -0.22, -0.12, -0.02, 0.08, 0.18, 0.28]
const ZEBRA_BODY_RADII: Triple = [0.5, 0.25, 0.2]
const ZEBRA_BODY_CENTRE: Triple = [0, 0.8, 0]
const ZEBRA_STRIPE_POSITIONS = [-0.44, -0.35, -0.26, -0.17, -0.08, 0.01, 0.1, 0.19, 0.28, 0.37, 0.45]
const STRIPE_PROTRUSION = 0.014

function stripeRing(color: Color, thickness: number, bodyRadii: Triple, bodyCentre: Triple, along: number) {
  const roundness = Math.sqrt(Math.max(0, 1 - (along / bodyRadii[0]) ** 2))
  return crossSectionDisc(color, thickness, bodyRadii[1] * roundness + STRIPE_PROTRUSION, bodyRadii[2] * roundness + STRIPE_PROTRUSION, [along, bodyCentre[1], 0])
}

const tigerSpec = memoized((): QuadrupedSpec => ({
  body: mergedPart([
    blob(TIGER_COLORS.fur, TIGER_BODY_RADII, TIGER_BODY_CENTRE),
    blob(TIGER_COLORS.fur, [0.22, 0.21, 0.19], [0.28, 0.5, 0]),
    blob(TIGER_COLORS.furShade, [0.22, 0.2, 0.19], [-0.28, 0.5, 0]),
    blob(TIGER_COLORS.belly, [0.32, 0.09, 0.15], [0, 0.36, 0]),
    ...TIGER_STRIPE_POSITIONS.map((along) => stripeRing(TIGER_COLORS.stripe, 0.022, TIGER_BODY_RADII, TIGER_BODY_CENTRE, along)),
  ]),
  head: mergedPart([
    blob(TIGER_COLORS.fur, [0.14, 0.15, 0.15], [0, 0, 0]),
    blob(TIGER_COLORS.fur, [0.15, 0.13, 0.14], [0.13, 0.02, 0]),
    blob(TIGER_COLORS.belly, [0.08, 0.06, 0.1], [0.24, -0.04, 0]),
    blob(TIGER_COLORS.belly, [0.06, 0.05, 0.06], [0.14, -0.06, -0.12]),
    blob(TIGER_COLORS.belly, [0.06, 0.05, 0.06], [0.14, -0.06, 0.12]),
    blob(TIGER_COLORS.nose, [0.025, 0.02, 0.03], [0.32, -0.01, 0]),
    blob(TIGER_COLORS.fur, [0.04, 0.05, 0.03], [0.04, 0.14, -0.09]),
    blob(TIGER_COLORS.fur, [0.04, 0.05, 0.03], [0.04, 0.14, 0.09]),
    blob(TIGER_COLORS.stripe, [0.015, 0.03, 0.02], [0.045, 0.14, -0.095]),
    blob(TIGER_COLORS.stripe, [0.015, 0.03, 0.02], [0.045, 0.14, 0.095]),
    blob(TIGER_COLORS.eye, [0.016, 0.016, 0.016], [0.2, 0.05, -0.085]),
    blob(TIGER_COLORS.eye, [0.016, 0.016, 0.016], [0.2, 0.05, 0.085]),
    blob(TIGER_COLORS.stripe, [0.012, 0.05, 0.02], [0.16, 0.1, -0.05]),
    blob(TIGER_COLORS.stripe, [0.012, 0.05, 0.02], [0.16, 0.1, 0.05]),
  ]),
  tail: mergedPart([
    blob(TIGER_COLORS.fur, [0.07, 0.045, 0.045], [-0.07, -0.02, 0]),
    blob(TIGER_COLORS.fur, [0.07, 0.04, 0.04], [-0.17, -0.05, 0]),
    blob(TIGER_COLORS.stripe, [0.05, 0.04, 0.04], [-0.25, -0.03, 0]),
    blob(TIGER_COLORS.fur, [0.06, 0.038, 0.038], [-0.32, 0.03, 0]),
    blob(TIGER_COLORS.stripe, [0.06, 0.04, 0.04], [-0.38, 0.1, 0]),
  ]),
  leg: mergedPart([
    limb(TIGER_COLORS.fur, 0.08, 0.055, 0.38),
    blob(TIGER_COLORS.stripe, [0.07, 0.014, 0.07], [0, -0.2, 0]),
    blob(TIGER_COLORS.belly, [0.085, 0.04, 0.065], [0.03, -0.37, 0]),
  ]),
  hipHeight: 0.4,
  frontHipAlong: 0.3,
  rearHipAlong: -0.3,
  hipAcross: 0.13,
  neckPivot: [0.4, 0.58, 0],
  loweredNeckShift: [0.02, -0.04],
  loweringAngle: 0.7,
  walkingHeadPitch: -0.3,
  tailPivot: [-0.42, 0.56, 0],
  tailSwish: { amplitude: 0.5, speed: 2.2 },
  swingAmplitude: 0.5,
  strideRadiansPerUnit: 9,
  modelScale: 0.85,
}))

const zebraSpec = memoized((): QuadrupedSpec => ({
  body: mergedPart([
    blob(ZEBRA_COLORS.coat, ZEBRA_BODY_RADII, ZEBRA_BODY_CENTRE),
    blob(ZEBRA_COLORS.coat, [0.26, 0.27, 0.2], [0.34, 0.8, 0]),
    blob(ZEBRA_COLORS.coatShade, [0.28, 0.26, 0.21], [-0.36, 0.82, 0]),
    ...ZEBRA_STRIPE_POSITIONS.map((along) => stripeRing(ZEBRA_COLORS.stripe, 0.017, ZEBRA_BODY_RADII, ZEBRA_BODY_CENTRE, along)),
  ]),
  head: mergedPart([
    blob(ZEBRA_COLORS.coat, [0.34, 0.1, 0.095], [0.22, 0.17, 0], [0, 0, 0.62]),
    blob(ZEBRA_COLORS.stripe, [0.02, 0.1, 0.1], [0.12, 0.1, 0], [0, 0, 0.62]),
    blob(ZEBRA_COLORS.stripe, [0.02, 0.1, 0.1], [0.24, 0.19, 0], [0, 0, 0.62]),
    blob(ZEBRA_COLORS.stripe, [0.07, 0.025, 0.015], [0.17, 0.3, 0], [0, 0, 0.62]),
    blob(ZEBRA_COLORS.stripe, [0.07, 0.025, 0.015], [0.25, 0.37, 0], [0, 0, 0.62]),
    blob(ZEBRA_COLORS.stripe, [0.07, 0.025, 0.015], [0.33, 0.44, 0], [0, 0, 0.62]),
    blob(ZEBRA_COLORS.coat, [0.2, 0.085, 0.075], [0.62, 0.4, 0], [0, 0, -0.3]),
    blob(ZEBRA_COLORS.muzzle, [0.075, 0.065, 0.068], [0.78, 0.335, 0], [0, 0, -0.3]),
    blob(ZEBRA_COLORS.stripe, [0.045, 0.05, 0.02], [0.52, 0.47, -0.075]),
    blob(ZEBRA_COLORS.stripe, [0.045, 0.05, 0.02], [0.52, 0.47, 0.075]),
    blob(ZEBRA_COLORS.stripe, [0.03, 0.075, 0.025], [0.47, 0.52, -0.055], [0, 0, 0.2]),
    blob(ZEBRA_COLORS.stripe, [0.03, 0.075, 0.025], [0.47, 0.52, 0.055], [0, 0, 0.2]),
    blob(ZEBRA_COLORS.eye, [0.014, 0.014, 0.014], [0.64, 0.44, -0.07]),
    blob(ZEBRA_COLORS.eye, [0.014, 0.014, 0.014], [0.64, 0.44, 0.07]),
  ]),
  tail: mergedPart([
    limb(ZEBRA_COLORS.coat, 0.03, 0.02, 0.3, [-0.02, 0, 0], [0, 0, 0.25]),
    blob(ZEBRA_COLORS.stripe, [0.035, 0.09, 0.035], [-0.1, -0.33, 0], [0, 0, 0.25]),
  ]),
  leg: mergedPart([
    limb(ZEBRA_COLORS.coat, 0.07, 0.04, 0.52),
    crossSectionDisc(ZEBRA_COLORS.stripe, 0.02, 0.062, 0.062, [0, -0.1, 0]),
    crossSectionDisc(ZEBRA_COLORS.stripe, 0.02, 0.055, 0.055, [0, -0.2, 0]),
    crossSectionDisc(ZEBRA_COLORS.stripe, 0.02, 0.048, 0.048, [0, -0.3, 0]),
    blob(ZEBRA_COLORS.stripe, [0.05, 0.035, 0.045], [0.01, -0.51, 0]),
  ]),
  hipHeight: 0.55,
  frontHipAlong: 0.34,
  rearHipAlong: -0.36,
  hipAcross: 0.13,
  neckPivot: [0.48, 0.95, 0],
  loweredNeckShift: [0.05, -0.1],
  loweringAngle: 1.45,
  walkingHeadPitch: -0.1,
  tailPivot: [-0.58, 0.9, 0],
  tailSwish: { amplitude: 0.3, speed: 1.8 },
  swingAmplitude: 0.45,
  strideRadiansPerUnit: 7,
  modelScale: 0.8,
}))

export function createTigerRig() {
  return createQuadrupedRig(tigerSpec())
}

export function createZebraRig() {
  return createQuadrupedRig(zebraSpec())
}
