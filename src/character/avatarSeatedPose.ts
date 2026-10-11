import { Quaternion, Vector3, type Object3D } from 'three'
import { aimBone } from './avatarAimPose'

const THIGH_DIRECTION = new Vector3(0, -0.08, 1)
const SHIN_DIRECTION = new Vector3(0, -1, 0.12)
const SIDES = ['L', 'R']

function legBones(root: Object3D, side: string) {
  const upperLeg = root.getObjectByName(`UpperLeg${side}`)
  const lowerLeg = root.getObjectByName(`LowerLeg${side}`)
  const foot = root.getObjectByName(`Foot${side}`)
  if (!upperLeg || !lowerLeg || !foot) return null
  return { upperLeg, lowerLeg, foot }
}

export function applySeatedLegs(root: Object3D, weight: number): void {
  root.updateMatrixWorld(true)
  const rootQuaternion = root.getWorldQuaternion(new Quaternion())
  for (const side of SIDES) {
    const bones = legBones(root, side)
    if (!bones) continue
    aimBone(bones.upperLeg, bones.lowerLeg, THIGH_DIRECTION, weight, rootQuaternion)
    bones.upperLeg.updateMatrixWorld(true)
    aimBone(bones.lowerLeg, bones.foot, SHIN_DIRECTION, weight, rootQuaternion)
    bones.lowerLeg.updateMatrixWorld(true)
  }
}
