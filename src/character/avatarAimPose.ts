import { Quaternion, Vector3, type Object3D } from 'three'

export interface ArmAim {
  upperArm: Vector3
  foreArm: Vector3
}

interface ArmBones {
  upperArm: Object3D
  foreArm: Object3D
  wrist: Object3D
}

function worldPositionOf(object: Object3D) {
  return object.getWorldPosition(new Vector3())
}

function aimBone(bone: Object3D, child: Object3D, direction: Vector3, weight: number, rootQuaternion: Quaternion) {
  if (bone.parent === null) return
  const targetWorld = direction.clone().applyQuaternion(rootQuaternion).normalize()
  const currentWorld = worldPositionOf(child).sub(worldPositionOf(bone)).normalize()
  const fullDelta = new Quaternion().setFromUnitVectors(currentWorld, targetWorld)
  const delta = new Quaternion().slerp(fullDelta, weight)
  const newWorldQuaternion = delta.multiply(bone.getWorldQuaternion(new Quaternion()))
  const parentWorldQuaternion = bone.parent.getWorldQuaternion(new Quaternion())
  bone.quaternion.copy(parentWorldQuaternion.invert().multiply(newWorldQuaternion))
}

function aimArm(bones: ArmBones, aim: ArmAim, weight: number, rootQuaternion: Quaternion) {
  aimBone(bones.upperArm, bones.foreArm, aim.upperArm, weight, rootQuaternion)
  bones.upperArm.updateMatrixWorld(true)
  aimBone(bones.foreArm, bones.wrist, aim.foreArm, weight, rootQuaternion)
}

function armBones(root: Object3D, suffix: 'L' | 'R'): ArmBones | null {
  const upperArm = root.getObjectByName(`UpperArm${suffix}`)
  const foreArm = root.getObjectByName(`LowerArm${suffix}`)
  const wrist = root.getObjectByName(`Wrist${suffix}`)
  if (!upperArm || !foreArm || !wrist) return null
  return { upperArm, foreArm, wrist }
}

export function applyArmAims(root: Object3D, aims: { left: ArmAim; right: ArmAim }, weight: number): void {
  const left = armBones(root, 'L')
  const right = armBones(root, 'R')
  if (!left || !right) return
  root.updateMatrixWorld(true)
  const rootQuaternion = root.getWorldQuaternion(new Quaternion())
  aimArm(left, aims.left, weight, rootQuaternion)
  aimArm(right, aims.right, weight, rootQuaternion)
}
