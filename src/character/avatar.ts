import { Group } from 'three'
import { createLocomotion, type AvatarMotion, type GestureName } from './avatarAnimation'
import { createRowing } from './avatarRowing'
import { avatarAssets } from './avatarAssets'
import { cloneRig } from './avatarRig'
import { createWardrobe } from './avatarWardrobe'
import type { Outfit } from './outfit'

export type { AvatarMotion }

export interface Avatar {
  object: Group
  setOutfit(outfit: Outfit): void
  update(motion: AvatarMotion): void
  playGesture(name: GestureName): void
  setSeated(isSeated: boolean): void
  setTalking(isTalking: boolean): void
  setRowing(isRowing: boolean): void
  dispose(): void
}

const MODEL_SCALE = 0.53
const LANDING_SQUASH_SECONDS = 0.25
const LANDING_SQUASH_DEPTH = 0.16
const SEATED_BODY_DROP = 0.04

export function createAvatar(outfit: Outfit): Avatar {
  const assets = avatarAssets()
  const object = new Group()
  const body = new Group()
  const model = new Group()
  const rig = cloneRig(assets)
  model.rotation.y = Math.PI
  model.scale.setScalar(MODEL_SCALE)
  model.add(rig.root)
  body.add(model)
  object.add(body)

  const wardrobe = createWardrobe(rig, assets)
  wardrobe.apply(outfit)
  const locomotion = createLocomotion(rig.root, assets.clips)
  const rowing = createRowing(object, rig.root)
  let wasInAir = false
  let landingSeconds = LANDING_SQUASH_SECONDS

  function trackLanding(motion: AvatarMotion) {
    if (wasInAir && !motion.inAir) landingSeconds = 0
    wasInAir = motion.inAir
    landingSeconds = Math.min(LANDING_SQUASH_SECONDS, landingSeconds + motion.deltaSeconds)
  }

  function applySquash() {
    const squash = Math.sin((landingSeconds / LANDING_SQUASH_SECONDS) * Math.PI) * LANDING_SQUASH_DEPTH
    body.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5)
  }

  function update(motion: AvatarMotion) {
    locomotion.update(motion)
    rowing.update(motion.deltaSeconds)
    trackLanding(motion)
    applySquash()
    body.position.y = -SEATED_BODY_DROP * locomotion.seatedWeight()
  }

  function setRowing(isRowing: boolean) {
    rowing.setRowing(isRowing)
    locomotion.setSeated(isRowing)
  }

  function dispose() {
    object.removeFromParent()
    locomotion.dispose()
    rig.skeleton.dispose()
  }

  return {
    object,
    setOutfit: wardrobe.apply,
    update,
    playGesture: locomotion.playGesture,
    setSeated: locomotion.setSeated,
    setTalking: locomotion.setTalking,
    setRowing,
    dispose,
  }
}
