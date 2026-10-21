import { Color } from 'three'
import { blob, limb, memoized, mergedPart } from './creatureParts'
import { createQuadrupedRig, type QuadrupedSpec } from './quadrupedRig'

const MACAQUE_COLORS = {
  fur: new Color('#1c1816'),
  furLight: new Color('#2b2522'),
  face: new Color('#c99a92'),
  faceDark: new Color('#8a5f5a'),
  rump: new Color('#d98a8a'),
  eye: new Color('#4a2c1c'),
}

const LEMUR_COLORS = {
  back: new Color('#8d8985'),
  crown: new Color('#6f6b68'),
  white: new Color('#f3f0ea'),
  black: new Color('#1f1b19'),
  eye: new Color('#3b2414'),
}

const LEMUR_TAIL_SEGMENT_COUNT = 14
const LEMUR_TAIL_HEIGHT = 0.6
const LEMUR_TAIL_BOW = 0.15
const SIDES = [-1, 1]

function lemurTail() {
  return Array.from({ length: LEMUR_TAIL_SEGMENT_COUNT }, (_, index) => {
    const progress = index / (LEMUR_TAIL_SEGMENT_COUNT - 1)
    const isBlack = index % 2 === 1 || index === LEMUR_TAIL_SEGMENT_COUNT - 1
    const radius = 0.045 - 0.015 * progress
    return blob(isBlack ? LEMUR_COLORS.black : LEMUR_COLORS.white, [radius * 1.5, radius * 1.5, radius], [-0.04 - LEMUR_TAIL_BOW * Math.sin(Math.PI * progress), 0.04 + LEMUR_TAIL_HEIGHT * progress, 0], [0, 0, -0.1])
  })
}

const macaqueSpec = memoized((): QuadrupedSpec => ({
  body: mergedPart([
    blob(MACAQUE_COLORS.fur, [0.26, 0.15, 0.13], [0, 0.33, 0]),
    blob(MACAQUE_COLORS.furLight, [0.15, 0.16, 0.13], [0.12, 0.35, 0]),
    blob(MACAQUE_COLORS.fur, [0.15, 0.13, 0.125], [-0.17, 0.31, 0]),
    blob(MACAQUE_COLORS.rump, [0.04, 0.045, 0.06], [-0.3, 0.29, 0]),
    blob(MACAQUE_COLORS.fur, [0.05, 0.05, 0.04], [-0.31, 0.33, 0]),
  ]),
  head: mergedPart([
    blob(MACAQUE_COLORS.fur, [0.1, 0.095, 0.095], [0.04, 0.03, 0]),
    blob(MACAQUE_COLORS.face, [0.05, 0.065, 0.075], [0.11, 0.0, 0]),
    blob(MACAQUE_COLORS.face, [0.085, 0.055, 0.065], [0.15, -0.03, 0]),
    blob(MACAQUE_COLORS.faceDark, [0.025, 0.02, 0.04], [0.225, -0.025, 0]),
    blob(MACAQUE_COLORS.fur, [0.035, 0.015, 0.085], [0.1, 0.055, 0]),
    blob(MACAQUE_COLORS.fur, [0.045, 0.1, 0.035], [0.0, 0.13, 0], [0, 0, 0.25]),
    blob(MACAQUE_COLORS.furLight, [0.04, 0.08, 0.03], [0.04, 0.12, 0], [0, 0, -0.1]),
    ...SIDES.flatMap((side) => [
      blob(MACAQUE_COLORS.eye, [0.014, 0.014, 0.014], [0.125, 0.03, side * 0.045]),
      blob(MACAQUE_COLORS.faceDark, [0.02, 0.032, 0.014], [0.0, 0.02, side * 0.1]),
    ]),
  ]),
  tail: mergedPart([blob(MACAQUE_COLORS.fur, [0.035, 0.03, 0.03], [-0.02, 0, 0])]),
  leg: mergedPart([
    limb(MACAQUE_COLORS.fur, 0.05, 0.032, 0.25),
    blob(MACAQUE_COLORS.fur, [0.075, 0.09, 0.07], [0, -0.04, 0]),
    blob(MACAQUE_COLORS.furLight, [0.06, 0.02, 0.04], [0.025, -0.25, 0]),
  ]),
  hipHeight: 0.26,
  frontHipAlong: 0.16,
  rearHipAlong: -0.18,
  hipAcross: 0.1,
  neckPivot: [0.25, 0.43, 0],
  loweredNeckShift: [0.04, -0.08],
  loweringAngle: 1.0,
  walkingHeadPitch: 0,
  tailPivot: [-0.3, 0.33, 0],
  tailSwish: { amplitude: 0.2, speed: 2.4 },
  seat: { bodyPitch: 0.95, bodyDrop: -0.05, frontLegAngle: 0.1, rearLegAngle: 1.5 },
  swingAmplitude: 0.55,
  strideRadiansPerUnit: 13,
  modelScale: 1,
}))

const lemurSpec = memoized((): QuadrupedSpec => ({
  body: mergedPart([
    blob(LEMUR_COLORS.back, [0.22, 0.1, 0.09], [0, 0.31, 0]),
    blob(LEMUR_COLORS.back, [0.12, 0.11, 0.09], [0.1, 0.32, 0]),
    blob(LEMUR_COLORS.back, [0.13, 0.1, 0.095], [-0.12, 0.3, 0]),
    blob(LEMUR_COLORS.white, [0.2, 0.05, 0.075], [0, 0.23, 0]),
  ]),
  head: mergedPart([
    blob(LEMUR_COLORS.crown, [0.065, 0.06, 0.06], [0.03, 0.025, 0]),
    blob(LEMUR_COLORS.white, [0.045, 0.045, 0.055], [0.07, 0.0, 0]),
    blob(LEMUR_COLORS.white, [0.07, 0.035, 0.04], [0.11, -0.02, 0]),
    blob(LEMUR_COLORS.black, [0.02, 0.016, 0.022], [0.17, -0.008, 0]),
    blob(LEMUR_COLORS.white, [0.04, 0.03, 0.02], [-0.01, 0.075, 0]),
    ...SIDES.flatMap((side) => [
      blob(LEMUR_COLORS.black, [0.03, 0.04, 0.016], [0.085, 0.03, side * 0.045], [0.4 * side, 0, 0]),
      blob(LEMUR_COLORS.eye, [0.012, 0.014, 0.012], [0.095, 0.032, side * 0.052]),
      blob(LEMUR_COLORS.crown, [0.02, 0.035, 0.03], [-0.01, 0.075, side * 0.05]),
      blob(LEMUR_COLORS.white, [0.018, 0.025, 0.012], [-0.005, 0.07, side * 0.062]),
    ]),
  ]),
  tail: mergedPart(lemurTail()),
  leg: mergedPart([
    limb(LEMUR_COLORS.back, 0.035, 0.02, 0.27),
    blob(LEMUR_COLORS.back, [0.055, 0.075, 0.05], [0, -0.04, 0]),
    blob(LEMUR_COLORS.black, [0.045, 0.014, 0.03], [0.02, -0.27, 0]),
  ]),
  hipHeight: 0.28,
  frontHipAlong: 0.12,
  rearHipAlong: -0.14,
  hipAcross: 0.075,
  neckPivot: [0.2, 0.37, 0],
  loweredNeckShift: [0.03, -0.07],
  loweringAngle: 1.0,
  walkingHeadPitch: 0.1,
  tailPivot: [-0.2, 0.26, 0],
  tailSwish: { amplitude: 0.18, speed: 2 },
  seat: { bodyPitch: 0.85, bodyDrop: -0.03, frontLegAngle: 0.1, rearLegAngle: 1.5 },
  swingAmplitude: 0.5,
  strideRadiansPerUnit: 15,
  modelScale: 1,
}))

export function createMacaqueRig() {
  return createQuadrupedRig(macaqueSpec())
}

export function createLemurRig() {
  return createQuadrupedRig(lemurSpec())
}
