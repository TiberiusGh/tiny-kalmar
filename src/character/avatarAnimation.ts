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
  jump: number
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
const FIDGET_CYCLE_SECONDS = 14
const FIDGET_START_SECONDS = 8
const WEIGHT_SMOOTHING = 0.15
const WEIGHT_EPSILON = 1e-4
const POSE_BLEND_SECONDS = 0.3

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
  if (motion.inAir) return { idle: 0, fidget: 0, walk: 0, run: 0, jump: 1 }
  const moving = share(motion.horizontalSpeed, STILL_SPEED, WALK_FULL_SPEED)
  const running = share(motion.horizontalSpeed, RUN_START_SPEED, RUN_FULL_SPEED)
  const stillness = 1 - moving
  return {
    idle: isFidgeting ? 0 : stillness,
    fidget: isFidgeting ? stillness : 0,
    walk: moving * (1 - running),
    run: moving * running,
    jump: 0,
  }
}

function normalized(weights: ClipWeights): ClipWeights {
  const total = weights.idle + weights.fidget + weights.walk + weights.run + weights.jump
  if (total < WEIGHT_EPSILON) return { idle: 1, fidget: 0, walk: 0, run: 0, jump: 0 }
  return { idle: weights.idle / total, fidget: weights.fidget / total, walk: weights.walk / total, run: weights.run / total, jump: weights.jump / total }
}

function runTimeScale(motion: AvatarMotion) {
  return clamp(motion.horizontalSpeed / RUN_CLIP_SPEED, MIN_RUN_TIME_SCALE, MAX_RUN_TIME_SCALE)
}

function walkTimeScale(motion: AvatarMotion) {
  return clamp(motion.horizontalSpeed / WALK_CLIP_SPEED, MIN_WALK_TIME_SCALE, MAX_WALK_TIME_SCALE)
}

function createPoseBlend() {
  let isOn = false
  let weight = 0
  return {
    set(on: boolean) {
      isOn = on
    },
    update(deltaSeconds: number) {
      const step = deltaSeconds / POSE_BLEND_SECONDS
      weight = clamp(weight + (isOn ? step : -step), 0, 1)
    },
    weight: () => weight,
  }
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
    jump: startedAction(mixer, clips.get('JumpAir')!),
    sit: startedAction(mixer, clips.get('SitIdle')!),
    talk: startedAction(mixer, clips.get('Talk')!),
  }
  const gestures = createGesturePlayer(mixer, clips, root)
  const weights: ClipWeights = { idle: 1, fidget: 0, walk: 0, run: 0, jump: 0 }
  const seated = createPoseBlend()
  const talking = createPoseBlend()
  let stillSeconds = 0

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
    weights.jump = approach(weights.jump, target.jump, deltaSeconds)
  }

  function applyToActions(motion: AvatarMotion, gestureWeight: number) {
    const blend = normalized(weights)
    const freeShare = 1 - gestureWeight
    const sitShare = seated.weight()
    const talkShare = talking.weight() * (1 - sitShare)
    const moveShare = 1 - sitShare - talkShare
    const entries: Array<[AnimationAction, number]> = [
      [actions.idle, blend.idle * moveShare],
      [actions.fidget, blend.fidget * moveShare],
      [actions.walk, blend.walk * moveShare],
      [actions.run, blend.run * moveShare],
      [actions.jump, blend.jump * moveShare],
      [actions.sit, sitShare],
      [actions.talk, talkShare],
    ]
    entries.forEach(([action, weight]) => action.setEffectiveWeight(weight * freeShare))
    actions.walk.setEffectiveTimeScale(walkTimeScale(motion))
    actions.run.setEffectiveTimeScale(runTimeScale(motion))
  }

  function update(motion: AvatarMotion) {
    trackStillness(motion)
    moveWeightsToward(targetWeights(motion, isFidgeting()), motion.deltaSeconds)
    applyToActions(motion, gestures.update(motion))
    mixer.update(motion.deltaSeconds)
    gestures.applyPose()
    seated.update(motion.deltaSeconds)
    talking.update(motion.deltaSeconds)
  }

  function dispose() {
    mixer.stopAllAction()
    mixer.uncacheRoot(root)
  }

  return { update, dispose, playGesture: gestures.play, setSeated: seated.set, setTalking: talking.set, seatedWeight: seated.weight }
}
