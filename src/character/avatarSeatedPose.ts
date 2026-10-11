import { Quaternion, Vector3, type Object3D } from 'three'
import { aimBone, applyArmAims } from './avatarAimPose'

const THIGH_DIRECTION = new Vector3(0, -0.08, 1)
const SHIN_DIRECTION = new Vector3(0, -1, 0.12)
const SIDES = ['L', 'R']
const HANDS_ON_THIGHS = {
  left: { upperArm: new Vector3(0.12, -1, 0.3), foreArm: new Vector3(0.05, -0.3, 1), palm: new Vector3(0, -1, 0) },
  right: { upperArm: new Vector3(-0.12, -1, 0.3), foreArm: new Vector3(-0.05, -0.3, 1), palm: new Vector3(0, -1, 0) },
}

interface LegBones {
  upperLeg: Object3D
  lowerLeg: Object3D
  foot: Object3D
}

function legBones(root: Object3D, side: string): LegBones | null {
  const upperLeg = root.getObjectByName(`UpperLeg${side}`)
  const lowerLeg = root.getObjectByName(`LowerLeg${side}`)
  const foot = root.getObjectByName(`Foot${side}`)
  if (!upperLeg || !lowerLeg || !foot) return null
  return { upperLeg, lowerLeg, foot }
}

function worldPositionOf(object: Object3D) {
  return object.getWorldPosition(new Vector3())
}

function worldQuaternionOf(object: Object3D) {
  return object.getWorldQuaternion(new Quaternion())
}

function shinAxisInBoneSpace(bones: LegBones) {
  const shinWorld = worldPositionOf(bones.foot).sub(worldPositionOf(bones.lowerLeg))
  return { axis: shinWorld.clone().normalize().applyQuaternion(worldQuaternionOf(bones.lowerLeg).invert()), length: shinWorld.length() }
}

function aimShin(lowerLeg: Object3D, shinAxis: Vector3, direction: Vector3, weight: number, rootQuaternion: Quaternion) {
  if (lowerLeg.parent === null) return
  const boneWorldQuaternion = worldQuaternionOf(lowerLeg)
  const currentWorld = shinAxis.clone().applyQuaternion(boneWorldQuaternion)
  const targetWorld = direction.clone().applyQuaternion(rootQuaternion).normalize()
  const delta = new Quaternion().slerp(new Quaternion().setFromUnitVectors(currentWorld, targetWorld), weight)
  const parentWorldQuaternion = worldQuaternionOf(lowerLeg.parent)
  lowerLeg.quaternion.copy(parentWorldQuaternion.invert().multiply(delta.multiply(boneWorldQuaternion)))
}

function placeFootAtShinEnd(bones: LegBones, shinAxis: Vector3, shinLength: number) {
  if (bones.foot.parent === null) return
  const shinEnd = worldPositionOf(bones.lowerLeg).addScaledVector(shinAxis.clone().applyQuaternion(worldQuaternionOf(bones.lowerLeg)), shinLength)
  bones.foot.position.copy(bones.foot.parent.worldToLocal(shinEnd))
}

function seatLeg(bones: LegBones, weight: number, rootQuaternion: Quaternion) {
  const shin = shinAxisInBoneSpace(bones)
  aimBone(bones.upperLeg, bones.lowerLeg, THIGH_DIRECTION, weight, rootQuaternion)
  bones.upperLeg.updateMatrixWorld(true)
  aimShin(bones.lowerLeg, shin.axis, SHIN_DIRECTION, weight, rootQuaternion)
  bones.lowerLeg.updateMatrixWorld(true)
  placeFootAtShinEnd(bones, shin.axis, shin.length)
  bones.foot.updateMatrixWorld(true)
}

export function applySeatedLegs(root: Object3D, weight: number): void {
  root.updateMatrixWorld(true)
  const rootQuaternion = root.getWorldQuaternion(new Quaternion())
  for (const side of SIDES) {
    const bones = legBones(root, side)
    if (bones) seatLeg(bones, weight, rootQuaternion)
  }
  applyArmAims(root, HANDS_ON_THIGHS, weight)
}
