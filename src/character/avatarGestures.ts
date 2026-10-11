import {
  AdditiveAnimationBlendMode,
  AnimationClip,
  Euler,
  LoopOnce,
  Quaternion,
  QuaternionKeyframeTrack,
  type AnimationAction,
  type AnimationMixer,
} from 'three'
import type { AvatarMotion } from './avatarAnimation'

export const GESTURE_NAMES = ['wave', 'sixSeven', 'cheer', 'greet'] as const
export type GestureName = (typeof GESTURE_NAMES)[number]

interface BoneMotion {
  bone: string
  rest: [number, number, number]
  swing: [number, number, number]
  phase: number
}

const FADE_IN_SECONDS = 0.25
const FADE_OUT_SECONDS = 0.3
const CANCEL_SECONDS = 0.15
const CANCEL_SPEED = 0.5
const SAMPLES_PER_SECOND = 30

interface ProceduralGestureSpec {
  durationSeconds: number
  cyclesPerSecond: number
  leftBones: BoneMotion[]
  rightPhaseOffset: number
}

const SIX_SEVEN: ProceduralGestureSpec = {
  durationSeconds: 2,
  cyclesPerSecond: 2,
  rightPhaseOffset: Math.PI,
  leftBones: [
    { bone: 'UpperArmL', rest: [0, 0, 0.35], swing: [0, 0, 0.12], phase: 0 },
    { bone: 'LowerArmL', rest: [0, 0, 1.5], swing: [0, 0, 0.5], phase: 0 },
    { bone: 'WristL', rest: [0, 1.4, 0], swing: [0, 0, 0], phase: 0 },
    { bone: 'ShoulderL', rest: [0, 0, 0.15], swing: [0, 0, 0.05], phase: 0 },
  ],
}

const CHEER: ProceduralGestureSpec = {
  durationSeconds: 1.6,
  cyclesPerSecond: 2.5,
  rightPhaseOffset: 0,
  leftBones: [
    { bone: 'UpperArmL', rest: [0, 0, 2.4], swing: [0, 0, 0.2], phase: 0 },
    { bone: 'LowerArmL', rest: [0, 0, 0.3], swing: [0, 0, 0.2], phase: 0 },
  ],
}

function mirroredToRight(motion: BoneMotion, phaseOffset: number): BoneMotion {
  return {
    bone: motion.bone.replace(/L$/, 'R'),
    rest: [motion.rest[0], -motion.rest[1], -motion.rest[2]],
    swing: [motion.swing[0], -motion.swing[1], -motion.swing[2]],
    phase: motion.phase + phaseOffset,
  }
}

function boneMotions(spec: ProceduralGestureSpec) {
  const rightBones = spec.leftBones.map((motion) => mirroredToRight(motion, spec.rightPhaseOffset))
  return [...spec.leftBones, ...rightBones]
}

function sampleQuaternion(motion: BoneMotion, angle: number) {
  const wave = Math.sin(angle + motion.phase)
  const euler = new Euler(
    motion.rest[0] + motion.swing[0] * wave,
    motion.rest[1] + motion.swing[1] * wave,
    motion.rest[2] + motion.swing[2] * wave,
  )
  return new Quaternion().setFromEuler(euler)
}

function boneTrack(motion: BoneMotion, gesture: ProceduralGestureSpec) {
  const sampleCount = Math.round(gesture.durationSeconds * SAMPLES_PER_SECOND) + 1
  const times: number[] = []
  const values: number[] = []
  for (let sample = 0; sample < sampleCount; sample++) {
    const seconds = sample / SAMPLES_PER_SECOND
    times.push(seconds)
    sampleQuaternion(motion, seconds * gesture.cyclesPerSecond * Math.PI * 2).toArray(values, values.length)
  }
  return new QuaternionKeyframeTrack(`${motion.bone}.quaternion`, times, values)
}

function proceduralClip(name: string, gesture: ProceduralGestureSpec) {
  return new AnimationClip(name, gesture.durationSeconds, boneMotions(gesture).map((motion) => boneTrack(motion, gesture)))
}

interface GestureDefinition {
  clip: AnimationClip
  isAdditive: boolean
}

function gestureDefinitions(clips: Map<string, AnimationClip>): Record<GestureName, GestureDefinition> {
  return {
    wave: { clip: clips.get('Wave')!, isAdditive: false },
    greet: { clip: clips.get('Interact')!, isAdditive: false },
    sixSeven: { clip: proceduralClip('SixSeven', SIX_SEVEN), isAdditive: true },
    cheer: { clip: proceduralClip('Cheer', CHEER), isAdditive: true },
  }
}

interface ActiveGesture {
  definition: GestureDefinition
  action: AnimationAction
  elapsedSeconds: number
  cancelledSeconds: number
}

export function createGesturePlayer(mixer: AnimationMixer, clips: Map<string, AnimationClip>) {
  const definitions = gestureDefinitions(clips)
  let active: ActiveGesture | null = null

  function actionFor(definition: GestureDefinition) {
    const action = mixer.clipAction(definition.clip)
    if (definition.isAdditive) action.blendMode = AdditiveAnimationBlendMode
    action.setLoop(LoopOnce, 1)
    action.clampWhenFinished = true
    return action
  }

  function stopActive() {
    if (!active) return
    active.action.stop()
    active = null
  }

  function play(name: GestureName) {
    stopActive()
    const definition = definitions[name]
    const action = actionFor(definition)
    action.reset().setEffectiveWeight(0).play()
    active = { definition, action, elapsedSeconds: 0, cancelledSeconds: 0 }
  }

  function envelope(gesture: ActiveGesture) {
    const fadeIn = gesture.elapsedSeconds / FADE_IN_SECONDS
    const fadeOut = (gesture.definition.clip.duration - gesture.elapsedSeconds) / FADE_OUT_SECONDS
    const cancel = 1 - gesture.cancelledSeconds / CANCEL_SECONDS
    return Math.max(0, Math.min(1, fadeIn, fadeOut, cancel))
  }

  function update(motion: AvatarMotion) {
    if (!active) return 0
    const gesture = active
    gesture.elapsedSeconds += motion.deltaSeconds
    const isCancelling = motion.horizontalSpeed > CANCEL_SPEED || motion.inAir
    if (isCancelling) gesture.cancelledSeconds += motion.deltaSeconds
    const isFinished = gesture.elapsedSeconds >= gesture.definition.clip.duration || gesture.cancelledSeconds >= CANCEL_SECONDS
    if (isFinished) {
      stopActive()
      return 0
    }
    const weight = envelope(gesture)
    gesture.action.setEffectiveWeight(weight)
    return gesture.definition.isAdditive ? 0 : weight
  }

  return { play, update }
}
