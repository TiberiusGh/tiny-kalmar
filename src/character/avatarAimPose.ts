import { Matrix4, Quaternion, Vector3, type Object3D } from 'three'

export interface ArmAim {
  upperArm: Vector3
  foreArm: Vector3
  palm: Vector3
}

type Side = 'L' | 'R'

interface ArmBones {
  side: Side
  upperArm: Object3D
  foreArm: Object3D
  wrist: Object3D
  fingerBase: Object3D
  thumb: Object3D
}

function worldPositionOf(object: Object3D) {
  return object.getWorldPosition(new Vector3())
}

export function aimBone(bone: Object3D, child: Object3D, direction: Vector3, weight: number, rootQuaternion: Quaternion) {
  if (bone.parent === null) return
  const targetWorld = direction.clone().applyQuaternion(rootQuaternion).normalize()
  const currentWorld = worldPositionOf(child).sub(worldPositionOf(bone)).normalize()
  const fullDelta = new Quaternion().setFromUnitVectors(currentWorld, targetWorld)
  const delta = new Quaternion().slerp(fullDelta, weight)
  const newWorldQuaternion = delta.multiply(bone.getWorldQuaternion(new Quaternion()))
  const parentWorldQuaternion = bone.parent.getWorldQuaternion(new Quaternion())
  bone.quaternion.copy(parentWorldQuaternion.invert().multiply(newWorldQuaternion))
}

function handFrame(forward: Vector3, palm: Vector3) {
  const handForward = forward.clone().normalize()
  const handPalm = palm.clone().addScaledVector(handForward, -palm.dot(handForward)).normalize()
  const handSide = new Vector3().crossVectors(handForward, handPalm)
  return new Matrix4().makeBasis(handForward, handPalm, handSide)
}

function currentPalm(bones: ArmBones, handForward: Vector3) {
  const thumb = worldPositionOf(bones.thumb).sub(worldPositionOf(bones.wrist))
  if (bones.side === 'L') return new Vector3().crossVectors(handForward, thumb)
  return new Vector3().crossVectors(thumb, handForward)
}

function aimHand(bones: ArmBones, aim: ArmAim, weight: number, rootQuaternion: Quaternion) {
  const wrist = bones.wrist
  if (wrist.parent === null) return
  const handForward = worldPositionOf(bones.fingerBase).sub(worldPositionOf(wrist)).normalize()
  const current = handFrame(handForward, currentPalm(bones, handForward))
  const target = handFrame(aim.foreArm.clone().applyQuaternion(rootQuaternion), aim.palm.clone().applyQuaternion(rootQuaternion))
  const fullDelta = new Quaternion().setFromRotationMatrix(target.multiply(current.transpose()))
  const delta = new Quaternion().slerp(fullDelta, weight)
  const newWorldQuaternion = delta.multiply(wrist.getWorldQuaternion(new Quaternion()))
  const parentWorldQuaternion = wrist.parent.getWorldQuaternion(new Quaternion())
  wrist.quaternion.copy(parentWorldQuaternion.invert().multiply(newWorldQuaternion))
}

function aimArm(bones: ArmBones, aim: ArmAim, weight: number, rootQuaternion: Quaternion) {
  aimBone(bones.upperArm, bones.foreArm, aim.upperArm, weight, rootQuaternion)
  bones.upperArm.updateMatrixWorld(true)
  aimBone(bones.foreArm, bones.wrist, aim.foreArm, weight, rootQuaternion)
  bones.foreArm.updateMatrixWorld(true)
  aimHand(bones, aim, weight, rootQuaternion)
}

function armBones(root: Object3D, side: Side): ArmBones | null {
  const upperArm = root.getObjectByName(`UpperArm${side}`)
  const foreArm = root.getObjectByName(`LowerArm${side}`)
  const wrist = root.getObjectByName(`Wrist${side}`)
  const fingerBase = root.getObjectByName(`Middle1${side}`)
  const thumb = root.getObjectByName(`Thumb2${side}`)
  if (!upperArm || !foreArm || !wrist || !fingerBase || !thumb) return null
  return { side, upperArm, foreArm, wrist, fingerBase, thumb }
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
