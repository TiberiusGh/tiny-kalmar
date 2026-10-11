import { Vector3, type Group, type Object3D } from 'three'
import { applyArmAims, type ArmAim } from './avatarAimPose'
import { createRowboat, ROWER_SEAT_ALONG } from './rowboat'
import { rowStrokeAt } from './rowStroke'

const BLEND_SECONDS = 0.3
const BOAT_LIFT = 0.12
const PALM_DOWN = new Vector3(0, -1, 0)
const CATCH_ARM = { upperArm: new Vector3(0.18, -0.35, 0.92), foreArm: new Vector3(0.08, -0.25, 0.97) }
const FINISH_ARM = { upperArm: new Vector3(0.3, -0.85, -0.45), foreArm: new Vector3(-0.35, 0.05, 0.93) }

function armAim(pull: number, sideSign: number): ArmAim {
  const upperArm = CATCH_ARM.upperArm.clone().lerp(FINISH_ARM.upperArm, pull)
  const foreArm = CATCH_ARM.foreArm.clone().lerp(FINISH_ARM.foreArm, pull)
  upperArm.x *= sideSign
  foreArm.x *= sideSign
  return { upperArm: upperArm.normalize(), foreArm: foreArm.normalize(), palm: PALM_DOWN }
}

export function createRowing(avatarObject: Group, rigRoot: Object3D) {
  const rowboat = createRowboat()
  rowboat.object.rotation.y = -Math.PI / 2
  rowboat.object.position.set(0, BOAT_LIFT, -ROWER_SEAT_ALONG)
  let isRowing = false
  let weight = 0
  let elapsedSeconds = 0

  function setRowing(rowing: boolean) {
    if (rowing === isRowing) return
    isRowing = rowing
    if (rowing) avatarObject.add(rowboat.object)
    else rowboat.object.removeFromParent()
    elapsedSeconds = 0
    weight = 0
  }

  function update(deltaSeconds: number) {
    if (!isRowing) return
    elapsedSeconds += deltaSeconds
    weight = Math.min(1, weight + deltaSeconds / BLEND_SECONDS)
    rowboat.pose(elapsedSeconds)
    const pull = rowStrokeAt(elapsedSeconds).pull
    applyArmAims(rigRoot, { left: armAim(pull, 1), right: armAim(pull, -1) }, weight)
  }

  return { setRowing, update }
}
