import { LoopOnce, LoopRepeat, Vector3, type AnimationAction, type AnimationClip, type AnimationMixer, type Object3D } from 'three'
import { applyArmAims, type ArmAim } from './avatarAimPose'
import type { AvatarMotion } from './avatarAnimation'

export const GESTURE_NAMES = ['wave', 'sixSeven', 'cheer', 'greet', 'dance'] as const
export type GestureName = (typeof GESTURE_NAMES)[number]

interface ArmAims {
  left: ArmAim
  right: ArmAim
}

interface ClipGestureDefinition {
  kind: 'clip'
  clip: AnimationClip
  repetitions: number
}

interface AimGestureDefinition {
  kind: 'aim'
  durationSeconds: number
  aimsAt: (seconds: number) => ArmAims
}

type GestureDefinition = ClipGestureDefinition | AimGestureDefinition

const FADE_IN_SECONDS = 0.25
const FADE_OUT_SECONDS = 0.3
const CANCEL_SECONDS = 0.15
const CANCEL_SPEED = 0.5
const DANCE_REPETITIONS = 4

function sixSevenAims(seconds: number): ArmAims {
  const bob = Math.sin(seconds * Math.PI * 2 * 2)
  return {
    left: { upperArm: new Vector3(0.35, -0.8, 0.45), foreArm: new Vector3(0.15, 0.25 + 0.5 * bob, 1), palm: new Vector3(0, 1, 0) },
    right: { upperArm: new Vector3(-0.35, -0.8, 0.45), foreArm: new Vector3(-0.15, 0.25 - 0.5 * bob, 1), palm: new Vector3(0, 1, 0) },
  }
}

function cheerAims(seconds: number): ArmAims {
  const bob = Math.sin(seconds * Math.PI * 2 * 2.5)
  return {
    left: { upperArm: new Vector3(0.45, 1, 0.1), foreArm: new Vector3(0.3, 1, 0.15 + 0.25 * bob), palm: new Vector3(0, 0, 1) },
    right: { upperArm: new Vector3(-0.45, 1, 0.1), foreArm: new Vector3(-0.3, 1, 0.15 + 0.25 * bob), palm: new Vector3(0, 0, 1) },
  }
}

function gestureDefinitions(clips: Map<string, AnimationClip>): Record<GestureName, GestureDefinition> {
  return {
    wave: { kind: 'clip', clip: clips.get('Wave')!, repetitions: 1 },
    greet: { kind: 'clip', clip: clips.get('Interact')!, repetitions: 1 },
    dance: { kind: 'clip', clip: clips.get('Dance')!, repetitions: DANCE_REPETITIONS },
    sixSeven: { kind: 'aim', durationSeconds: 2.2, aimsAt: sixSevenAims },
    cheer: { kind: 'aim', durationSeconds: 1.6, aimsAt: cheerAims },
  }
}

function gestureDuration(definition: GestureDefinition) {
  if (definition.kind === 'clip') return definition.clip.duration * definition.repetitions
  return definition.durationSeconds
}

interface ActiveGesture {
  definition: GestureDefinition
  action: AnimationAction | null
  elapsedSeconds: number
  cancelledSeconds: number
}

export function createGesturePlayer(mixer: AnimationMixer, clips: Map<string, AnimationClip>, root: Object3D) {
  const definitions = gestureDefinitions(clips)
  let active: ActiveGesture | null = null

  function actionFor(definition: ClipGestureDefinition) {
    const action = mixer.clipAction(definition.clip)
    action.setLoop(definition.repetitions === 1 ? LoopOnce : LoopRepeat, definition.repetitions)
    action.clampWhenFinished = true
    return action
  }

  function stopActive() {
    if (!active) return
    if (active.action) active.action.stop()
    active = null
  }

  function startClipGesture(definition: ClipGestureDefinition) {
    const action = actionFor(definition)
    action.reset().setEffectiveWeight(0).play()
    active = { definition, action, elapsedSeconds: 0, cancelledSeconds: 0 }
  }

  function play(name: GestureName) {
    stopActive()
    const definition = definitions[name]
    if (definition.kind === 'clip') {
      startClipGesture(definition)
      return
    }
    active = { definition, action: null, elapsedSeconds: 0, cancelledSeconds: 0 }
  }

  function envelope(gesture: ActiveGesture) {
    const fadeIn = gesture.elapsedSeconds / FADE_IN_SECONDS
    const fadeOut = (gestureDuration(gesture.definition) - gesture.elapsedSeconds) / FADE_OUT_SECONDS
    const cancel = 1 - gesture.cancelledSeconds / CANCEL_SECONDS
    return Math.max(0, Math.min(1, fadeIn, fadeOut, cancel))
  }

  function advance(gesture: ActiveGesture, motion: AvatarMotion) {
    gesture.elapsedSeconds += motion.deltaSeconds
    const isCancelling = motion.horizontalSpeed > CANCEL_SPEED || motion.inAir
    if (isCancelling) gesture.cancelledSeconds += motion.deltaSeconds
  }

  function hasFinished(gesture: ActiveGesture) {
    if (gesture.elapsedSeconds >= gestureDuration(gesture.definition)) return true
    return gesture.cancelledSeconds >= CANCEL_SECONDS
  }

  function update(motion: AvatarMotion) {
    if (!active) return 0
    const gesture = active
    advance(gesture, motion)
    if (hasFinished(gesture)) {
      stopActive()
      return 0
    }
    if (!gesture.action) return 0
    const weight = envelope(gesture)
    gesture.action.setEffectiveWeight(weight)
    return weight
  }

  function applyPose() {
    if (!active) return
    if (active.definition.kind !== 'aim') return
    applyArmAims(root, active.definition.aimsAt(active.elapsedSeconds), envelope(active))
  }

  return { play, update, applyPose }
}
