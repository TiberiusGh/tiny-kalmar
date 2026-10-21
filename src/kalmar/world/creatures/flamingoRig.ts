import { Color, Group, MathUtils } from 'three'
import { blob, limb, memoized, mergedPart, partMesh } from './creatureParts'
import type { CreatureRig } from './quadrupedRig'
import type { WandererState } from './wanderer'

const COLORS = {
  feather: new Color('#ee6f96'),
  featherLight: new Color('#f9b4c8'),
  featherDeep: new Color('#e2557f'),
  wingTip: new Color('#2a2420'),
  leg: new Color('#e0587f'),
  beakBase: new Color('#f8cdd9'),
  beakTip: new Color('#2a2420'),
  eye: new Color('#f2d04a'),
}

const MODEL_SCALE = 0.85
const LEG_SEGMENT_LENGTH = 0.28
const HIP_HEIGHT = 0.56
const HIP_ACROSS = 0.05
const NECK_BASE = { along: 0.17, height: 0.72 }
const NECK_SEGMENT_LENGTH = 0.085
const RESTING_NECK_BENDS = [-0.5, 0.2, 0.25, 0.3, 0.15, -0.2, -0.6]
const FEEDING_NECK_BENDS = [-0.3, -0.45, -0.4, -0.3, -0.2, -0.1, -0.05]
const RESTING_HEAD_PITCH = -0.3
const FEEDING_HEAD_PITCH = 1.3
const SWAY_SPEED = 0.9
const SWAY_AMPLITUDE = 0.1
const SWING_AMPLITUDE = 0.5
const STRIDE_RADIANS_PER_UNIT = 14
const KNEE_BEND = 0.7
const LIFTED_UPPER_LEG = 0.4
const LIFTED_KNEE = -2.5
const LIFT_RATE = 3
const WALK_BLEND_RATE = 5
const MOVING_SPEED_THRESHOLD = 0.02
const LEG_SIDES = [-1, 1]

const flamingoGeometry = memoized(() => ({
  body: mergedPart([
    blob(COLORS.featherLight, [0.22, 0.12, 0.1], [0, 0.62, 0]),
    blob(COLORS.featherLight, [0.13, 0.11, 0.09], [0.14, 0.65, 0]),
    blob(COLORS.feather, [0.2, 0.08, 0.115], [-0.03, 0.68, 0]),
    blob(COLORS.featherDeep, [0.14, 0.05, 0.12], [-0.08, 0.72, 0]),
    blob(COLORS.wingTip, [0.1, 0.035, 0.1], [-0.22, 0.65, 0]),
    blob(COLORS.featherLight, [0.07, 0.04, 0.05], [-0.28, 0.6, 0]),
  ]),
  upperLeg: mergedPart([limb(COLORS.leg, 0.014, 0.011, LEG_SEGMENT_LENGTH), blob(COLORS.featherDeep, [0.022, 0.022, 0.022], [0, -LEG_SEGMENT_LENGTH, 0])]),
  lowerLeg: mergedPart([limb(COLORS.leg, 0.011, 0.009, LEG_SEGMENT_LENGTH), blob(COLORS.leg, [0.06, 0.008, 0.04], [0.03, -LEG_SEGMENT_LENGTH, 0])]),
  neckSegments: RESTING_NECK_BENDS.map((_, index) => {
    const color = new Color().lerpColors(COLORS.featherLight, COLORS.feather, index / (RESTING_NECK_BENDS.length - 1))
    return mergedPart([limb(color, 0.024, 0.02, NECK_SEGMENT_LENGTH + 0.01, [0, 0, 0], [Math.PI, 0, 0])])
  }),
  head: mergedPart([
    blob(COLORS.feather, [0.05, 0.04, 0.036], [0.03, 0, 0]),
    blob(COLORS.beakBase, [0.05, 0.026, 0.028], [0.09, -0.008, 0], [0, 0, -0.1]),
    blob(COLORS.beakBase, [0.04, 0.022, 0.024], [0.14, -0.024, 0], [0, 0, -0.5]),
    blob(COLORS.beakTip, [0.035, 0.018, 0.02], [0.175, -0.055, 0], [0, 0, -1.0]),
    blob(COLORS.eye, [0.012, 0.012, 0.012], [0.045, 0.014, -0.034]),
    blob(COLORS.eye, [0.012, 0.012, 0.012], [0.045, 0.014, 0.034]),
  ]),
}))

interface FlamingoLeg {
  hip: Group
  knee: Group
}

function createLeg(side: number): FlamingoLeg {
  const geometry = flamingoGeometry()
  const hip = new Group()
  hip.position.set(0, HIP_HEIGHT, side * HIP_ACROSS)
  hip.add(partMesh('upper-leg', geometry.upperLeg))
  const knee = new Group()
  knee.position.y = -LEG_SEGMENT_LENGTH
  knee.add(partMesh('lower-leg', geometry.lowerLeg))
  hip.add(knee)
  return { hip, knee }
}

function createNeck() {
  const geometry = flamingoGeometry()
  const base = new Group()
  base.position.set(NECK_BASE.along, NECK_BASE.height, 0)
  base.rotation.order = 'YZX'
  const segments = RESTING_NECK_BENDS.map((_, index) => {
    const segment = new Group()
    segment.add(partMesh('neck', geometry.neckSegments[index]))
    return segment
  })
  const head = new Group()
  head.position.y = NECK_SEGMENT_LENGTH
  head.add(partMesh('head', geometry.head))
  segments[segments.length - 1].add(head)
  segments.forEach((segment, index) => {
    if (index > 0) segment.position.y = NECK_SEGMENT_LENGTH
    ;(index === 0 ? base : segments[index - 1]).add(segment)
  })
  return { base, segments, head }
}

export function createFlamingoRig(): CreatureRig {
  const root = new Group()
  root.scale.setScalar(MODEL_SCALE)
  const legs = LEG_SIDES.map(createLeg)
  const neck = createNeck()
  root.add(partMesh('body', flamingoGeometry().body), neck.base, ...legs.map((leg) => leg.hip))
  let walkBlend = 0
  let liftBlend = 0

  function poseLegs(phase: number) {
    legs.forEach((leg, index) => {
      const stride = phase + index * Math.PI
      const walkSwing = Math.sin(stride) * SWING_AMPLITUDE * walkBlend
      const walkKnee = -Math.max(0, Math.cos(stride)) * KNEE_BEND * walkBlend
      const lift = index === 0 ? liftBlend : 0
      leg.hip.rotation.z = MathUtils.lerp(walkSwing, LIFTED_UPPER_LEG, lift)
      leg.knee.rotation.z = MathUtils.lerp(walkKnee, LIFTED_KNEE, lift)
    })
  }

  function poseNeck(state: WandererState, elapsedSeconds: number) {
    neck.base.rotation.y = state.headYaw
    neck.segments.forEach((segment, index) => {
      const sway = Math.sin(elapsedSeconds * SWAY_SPEED + index * 0.9) * SWAY_AMPLITUDE * (1 - state.headLowering)
      segment.rotation.z = RESTING_NECK_BENDS[index] + sway + FEEDING_NECK_BENDS[index] * state.headLowering
    })
    neck.head.rotation.z = MathUtils.lerp(RESTING_HEAD_PITCH, FEEDING_HEAD_PITCH, state.headLowering)
  }

  return {
    root,
    pose(state, elapsedSeconds, deltaSeconds) {
      const blendStep = Math.min(1, WALK_BLEND_RATE * deltaSeconds)
      walkBlend = MathUtils.clamp(walkBlend + ((state.speed > MOVING_SPEED_THRESHOLD ? 1 : 0) - walkBlend) * blendStep, 0, 1)
      const liftTarget = state.legLifted && state.activity !== 'walking' ? 1 : 0
      liftBlend = MathUtils.clamp(liftBlend + (liftTarget - liftBlend) * Math.min(1, LIFT_RATE * deltaSeconds), 0, 1)
      poseLegs(state.walkedDistance * STRIDE_RADIANS_PER_UNIT)
      poseNeck(state, elapsedSeconds)
    },
  }
}
