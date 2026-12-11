import type { Document, Node } from '@gltf-transform/core'
import { Matrix4, Vector3 } from 'three'

export interface RestPose {
  jointNames: string[]
  inverseBindByJointName: Map<string, Matrix4>
  jointByName: Map<string, Node>
}

export function restPoseOf(document: Document): RestPose {
  const skin = document.getRoot().listSkins()[0]
  const inverseBindArray = skin.getInverseBindMatrices()!.getArray()!
  const inverseBindByJointName = new Map<string, Matrix4>()
  const jointByName = new Map<string, Node>()
  skin.listJoints().forEach((joint, index) => {
    inverseBindByJointName.set(joint.getName(), new Matrix4().fromArray(inverseBindArray, index * 16))
    jointByName.set(joint.getName(), joint)
  })
  return { jointNames: skin.listJoints().map((joint) => joint.getName()), inverseBindByJointName, jointByName }
}

function retargetMatrices(document: Document, reference: RestPose) {
  const source = restPoseOf(document)
  return document
    .getRoot()
    .listSkins()[0]
    .listJoints()
    .map((joint) => {
      const sourceInverseBind = source.inverseBindByJointName.get(joint.getName())!
      const referenceInverseBind = reference.inverseBindByJointName.get(joint.getName())!
      return referenceInverseBind.clone().invert().multiply(sourceInverseBind)
    })
}

export function retargetPrimitives(document: Document, reference: RestPose, meshNodes: Node[]) {
  const matrices = retargetMatrices(document, reference)
  const position = new Vector3()
  const normal = new Vector3()
  const blendedPosition = new Vector3()
  const blendedNormal = new Vector3()
  meshNodes
    .flatMap((node) => node.getMesh()!.listPrimitives())
    .forEach((primitive) => {
      const positions = primitive.getAttribute('POSITION')!
      const normals = primitive.getAttribute('NORMAL')!
      const joints = primitive.getAttribute('JOINTS_0')!
      const weights = primitive.getAttribute('WEIGHTS_0')!
      for (let vertex = 0; vertex < positions.getCount(); vertex++) {
        const jointIndices = joints.getElement(vertex, [])
        const jointWeights = weights.getElement(vertex, [])
        position.fromArray(positions.getElement(vertex, []))
        normal.fromArray(normals.getElement(vertex, []))
        blendedPosition.set(0, 0, 0)
        blendedNormal.set(0, 0, 0)
        jointIndices.forEach((jointIndex, slot) => {
          const weight = jointWeights[slot]
          if (weight === 0) return
          blendedPosition.addScaledVector(position.clone().applyMatrix4(matrices[jointIndex]), weight)
          blendedNormal.addScaledVector(normal.clone().transformDirection(matrices[jointIndex]), weight)
        })
        positions.setElement(vertex, blendedPosition.toArray())
        normals.setElement(vertex, blendedNormal.normalize().toArray())
      }
    })
}

export function applyReferenceRestPose(document: Document, reference: RestPose) {
  const skin = document.getRoot().listSkins()[0]
  const joints = skin.listJoints()
  const inverseBindArray = skin.getInverseBindMatrices()!.getArray()!
  if (joints.some((joint, index) => joint.getName() !== reference.jointNames[index])) throw new Error('Joint order differs from the reference skeleton')
  joints.forEach((joint, index) => {
    reference.inverseBindByJointName.get(joint.getName())!.toArray(inverseBindArray, index * 16)
    const referenceJoint = reference.jointByName.get(joint.getName())!
    joint.setTranslation(referenceJoint.getTranslation())
    joint.setRotation(referenceJoint.getRotation())
    joint.setScale(referenceJoint.getScale())
  })
  skin.getInverseBindMatrices()!.setArray(inverseBindArray)
}
