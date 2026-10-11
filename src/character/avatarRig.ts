import { Bone, Group, Mesh, Skeleton } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import type { AvatarAssets } from './avatarAssets'

export interface AvatarRig {
  root: Group
  skeleton: Skeleton
  headBone: Bone
  bones: Map<string, Bone>
}

const HEAD_BONE_NAME = 'Head'
const HEAD_SCALE = 1.6

const CARTOON_BONE_SCALES: Record<string, [number, number, number]> = {
  'UpperArm.L': [1.3, 1, 1.3],
  'UpperArm.R': [1.3, 1, 1.3],
  'UpperLeg.L': [1.25, 1, 1.25],
  'UpperLeg.R': [1.25, 1, 1.25],
  'Wrist.L': [1.25, 1.25, 1.25],
  'Wrist.R': [1.25, 1.25, 1.25],
  'Foot.L': [1.2, 1.2, 1.2],
  'Foot.R': [1.2, 1.2, 1.2],
}

function removeTemplateMeshes(root: Group) {
  const templateMeshes: Mesh[] = []
  root.traverse((object) => {
    if (object instanceof Mesh) templateMeshes.push(object)
  })
  templateMeshes.forEach((mesh) => mesh.removeFromParent())
}

function bonesByName(root: Group) {
  const bones = new Map<string, Bone>()
  root.traverse((object) => {
    if (object instanceof Bone) bones.set(object.name, object)
  })
  return bones
}

function applyCartoonProportions(bones: Map<string, Bone>) {
  Object.entries(CARTOON_BONE_SCALES).forEach(([name, scale]) => {
    const bone = bones.get(name)
    if (bone) bone.scale.set(...scale)
  })
}

export function cloneRig(assets: AvatarAssets): AvatarRig {
  const root = clone(assets.rigTemplate) as Group
  removeTemplateMeshes(root)
  const bones = bonesByName(root)
  const skeleton = new Skeleton(assets.boneNames.map((name) => bones.get(name)!), assets.boneInverses)
  const headBone = bones.get(HEAD_BONE_NAME)!
  headBone.scale.setScalar(HEAD_SCALE)
  applyCartoonProportions(bones)
  return { root, skeleton, headBone, bones }
}
