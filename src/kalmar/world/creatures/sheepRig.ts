import { Color } from 'three'
import { blob, limb, memoized, mergedPart, type Triple } from './creatureParts'
import { createQuadrupedRig, type QuadrupedSpec } from './quadrupedRig'

const COLORS = {
  wool: new Color('#f1eee6'),
  woolShade: new Color('#e2ddcd'),
  woolLight: new Color('#faf8f1'),
  face: new Color('#2f2723'),
  muzzle: new Color('#443832'),
  nose: new Color('#a9847a'),
  eye: new Color('#e9e2a3'),
  hoof: new Color('#1d1815'),
}

const WOOL_BLOBS: { color: Color; radii: Triple; position: Triple }[] = [
  { color: COLORS.wool, radii: [0.27, 0.19, 0.19], position: [0, 0.34, 0] },
  { color: COLORS.wool, radii: [0.17, 0.17, 0.17], position: [0.17, 0.34, 0] },
  { color: COLORS.wool, radii: [0.18, 0.18, 0.18], position: [-0.18, 0.35, 0] },
  { color: COLORS.woolLight, radii: [0.2, 0.1, 0.15], position: [0, 0.47, 0] },
  { color: COLORS.woolShade, radii: [0.2, 0.1, 0.15], position: [0, 0.23, 0] },
  { color: COLORS.woolShade, radii: [0.16, 0.13, 0.1], position: [0.02, 0.31, -0.14] },
  { color: COLORS.woolShade, radii: [0.16, 0.13, 0.1], position: [0.02, 0.31, 0.14] },
  { color: COLORS.woolLight, radii: [0.1, 0.1, 0.1], position: [0.14, 0.43, -0.1] },
  { color: COLORS.woolLight, radii: [0.1, 0.1, 0.1], position: [0.14, 0.43, 0.1] },
  { color: COLORS.wool, radii: [0.1, 0.1, 0.1], position: [-0.22, 0.4, -0.09] },
  { color: COLORS.wool, radii: [0.1, 0.1, 0.1], position: [-0.22, 0.4, 0.09] },
  { color: COLORS.woolLight, radii: [0.13, 0.13, 0.13], position: [0.3, 0.4, 0] },
]

const sheepSpec = memoized((): QuadrupedSpec => ({
  body: mergedPart(WOOL_BLOBS.map(({ color, radii, position }) => blob(color, radii, position))),
  head: mergedPart([
    blob(COLORS.face, [0.1, 0.085, 0.075], [0.1, 0, 0]),
    blob(COLORS.muzzle, [0.065, 0.05, 0.05], [0.185, -0.025, 0]),
    blob(COLORS.nose, [0.018, 0.014, 0.025], [0.245, -0.012, 0]),
    blob(COLORS.face, [0.07, 0.022, 0.04], [0.04, 0.025, -0.11], [0.5, 0, -0.35]),
    blob(COLORS.face, [0.07, 0.022, 0.04], [0.04, 0.025, 0.11], [-0.5, 0, -0.35]),
    blob(COLORS.woolLight, [0.055, 0.04, 0.06], [0.04, 0.075, 0]),
    blob(COLORS.eye, [0.014, 0.014, 0.014], [0.14, 0.03, -0.062]),
    blob(COLORS.eye, [0.014, 0.014, 0.014], [0.14, 0.03, 0.062]),
  ]),
  tail: mergedPart([blob(COLORS.wool, [0.06, 0.075, 0.05], [-0.04, -0.03, 0])]),
  leg: mergedPart([limb(COLORS.face, 0.03, 0.021, 0.2), blob(COLORS.hoof, [0.026, 0.02, 0.026], [0.006, -0.2, 0])]),
  hipHeight: 0.22,
  frontHipAlong: 0.15,
  rearHipAlong: -0.15,
  hipAcross: 0.1,
  neckPivot: [0.3, 0.4, 0],
  loweredNeckShift: [0.03, -0.07],
  loweringAngle: 1.2,
  walkingHeadPitch: -0.05,
  tailPivot: [-0.29, 0.38, 0],
  tailSwish: { amplitude: 0.35, speed: 3 },
  swingAmplitude: 0.5,
  strideRadiansPerUnit: 20,
  modelScale: 1,
}))

export function createSheepRig(scale: number) {
  return createQuadrupedRig({ ...sheepSpec(), modelScale: scale })
}
