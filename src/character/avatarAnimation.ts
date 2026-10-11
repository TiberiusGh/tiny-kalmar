import { applySeatedLegs } from './avatarSeatedPose'
import { createGesturePlayer, type GestureName } from './avatarGestures'
import { AnimationAction, AnimationMixer, LoopRepeat, type AnimationClip, type Object3D } from 'three'

export type { GestureName }

export interface AvatarMotion {
  deltaSeconds: number
  horizontalSpeed: number
  inAir: boolean
}

interface ClipWeights {
  idle: number
  fidget: number
  walk: number
  run: number
}

const STILL_SPEED = 0.15
const WALK_FULL_SPEED = 0.9
const RUN_START_SPEED = 1.6
const RUN_FULL_SPEED = 2.6
const WALK_CLIP_SPEED = 0.9
const RUN_CLIP_SPEED = 3
const MIN_WALK_TIME_SCALE = 0.6
const MAX_WALK_TIME_SCALE = 1.4
const MIN_RUN_TIME_SCALE = 0.7
const MAX_RUN_TIME_SCALE = 1.8
const AIR_RUN_TIME_SCALE = 0.4
const FIDGET_CYCLE_SECONDS = 14
const FIDGET_START_SECONDS = 8
const WEIGHT_SMOOTHING = 0.15
const WEIGHT_EPSILON = 1e-4
const SEATED_BLEND_SECONDS = 0.3

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value))
}

function share(value: number, start: number, end: number) {
  return clamp((value - start) / (end - start), 0, 1)
}

function approach(current: number, target: number, deltaSeconds: number) {
  return current + (target - current) * (1 - Math.pow(1 - WEIGHT_SMOOTHING, deltaSeconds * 60))
}

function targetWeights(motion: AvatarMotion, isFidgeting: boolean): ClipWeights {
  if (motion.inAir) return { idle: 0, fidget: 0, walk: 0, run: 1 }
  const moving = share(motion.horizontalSpeed, STILL_SPEED, WALK_FULL_SPEED)
  const running = share(motion.horizontalSpeed, RUN_START_SPEED, RUN_FULL_SPEED)
  const stillness = 1 - moving
  return {
    idle: isFidgeting ? 0 : stillness,
    fidget: isFidgeting ? stillness : 0,
    walk: moving * (1 - running),
    run: moving * running,
  }
}

function normalized(weights: ClipWeights): ClipWeights {
  const total = weights.idle + weights.fidget + weights.walk + weights.run
  if (total < WEIGHT_EPSILON) return { idle: 1, fidget: 0, walk: 0, run: 0 }
  return { idle: weights.idle / total, fidget: weights.fidget / total, walk: weights.walk / total, run: weights.run / total }
}

function runTimeScale(motion: AvatarMotion) {
  if (motion.inAir) return AIR_RUN_TIME_SCALE
  return clamp(motion.horizontalSpeed / RUN_CLIP_SPEED, MIN_RUN_TIME_SCALE, MAX_RUN_TIME_SCALE)
}

function walkTimeScale(motion: AvatarMotion) {
  return clamp(motion.horizontalSpeed / WALK_CLIP_SPEED, MIN_WALK_TIME_SCALE, MAX_WALK_TIME_SCALE)
}

function startedAction(mixer: AnimationMixer, clip: AnimationClip) {
  const action = mixer.clipAction(clip)
  action.setLoop(LoopRepeat, Infinity)
  action.time = Math.random() * clip.duration
  action.play()
  return action
}

export function createLocomotion(root: Object3D, clips: Map<string, AnimationClip>) {
  const mixer = new AnimationMixer(root)
  const actions = {
    idle: startedAction(mixer, clips.get('Idle_Neutral')!),
    fidget: startedAction(mixer, clips.get('Idle')!),
    walk: startedAction(mixer, clips.get('Walk')!),
    run: startedAction(mixer, clips.get('Run')!),
  }
  const gestures = createGesturePlayer(mixer, clips, root)
  const weights: ClipWeights = { idle: 1, fidget: 0, walk: 0, run: 0 }
  let stillSeconds = 0
  let isSeated = false
  let seatedWeight = 0

  function trackStillness(motion: AvatarMotion) {
    const isStill = motion.horizontalSpeed < STILL_SPEED && !motion.inAir
    stillSeconds = isStill ? stillSeconds + motion.deltaSeconds : 0
  }

  function isFidgeting() {
    return stillSeconds % FIDGET_CYCLE_SECONDS > FIDGET_START_SECONDS
  }

  function moveWeightsToward(target: ClipWeights, deltaSeconds: number) {
    weights.idle = approach(weights.idle, target.idle, deltaSeconds)
    weights.fidget = approach(weights.fidget, target.fidget, deltaSeconds)
    weights.walk = approach(weights.walk, target.walk, deltaSeconds)
    weights.run = approach(weights.run, target.run, deltaSeconds)
  }

  function applyToActions(motion: AvatarMotion, gestureWeight: number) {
    const blend = normalized(weights)
    const entries: Array<[AnimationAction, number]> = [
      [actions.idle, blend.idle],
      [actions.fidget, blend.fidget],
      [actions.walk, blend.walk],
      [actions.run, blend.run],
    ]
    entries.forEach(([action, weight]) => action.setEffectiveWeight(weight * (1 - gestureWeight)))
    actions.walk.setEffectiveTimeScale(walkTimeScale(motion))
    actions.run.setEffectiveTimeScale(runTimeScale(motion))
  }

  function update(motion: AvatarMotion) {
    trackStillness(motion)
    moveWeightsToward(targetWeights(motion, isFidgeting()), motion.deltaSeconds)
    applyToActions(motion, gestures.update(motion))
    mixer.update(motion.deltaSeconds)
    gestures.applyPose()
    trackSeated(motion.deltaSeconds)
    if (seatedWeight > 0) applySeatedLegs(root, seatedWeight)
  }

  function trackSeated(deltaSeconds: number) {
    const step = deltaSeconds / SEATED_BLEND_SECONDS
    seatedWeight = clamp(seatedWeight + (isSeated ? step : -step), 0, 1)
  }

  function setSeated(seated: boolean) {
    isSeated = seated
  }

  function dispose() {
    mixer.stopAllAction()
    mixer.uncacheRoot(root)
  }

  return { update, dispose, playGesture: gestures.play, setSeated, seatedWeight: () => seatedWeight }
}
