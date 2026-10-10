import { Bone, Group, Skeleton, SkinnedMesh } from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import type { AvatarAssets } from './avatarAssets'

export interface AvatarRig {
  root: Group
  skeleton: Skeleton
  headBone: Bone
}

const HEAD_BONE_NAME = 'Head'
const HEAD_SCALE = 1.6

function removeAnchorMeshes(root: Group) {
  const anchorMeshes: SkinnedMesh[] = []
  root.traverse((object) => {
    if (object instanceof SkinnedMesh) anchorMeshes.push(object)
  })
  anchorMeshes.forEach((mesh) => mesh.removeFromParent())
}

function bonesByName(root: Group) {
  const bones = new Map<string, Bone>()
  root.traverse((object) => {
    if (object instanceof Bone) bones.set(object.name, object)
  })
  return bones
}

export function cloneRig(assets: AvatarAssets): AvatarRig {
  const root = clone(assets.rigTemplate) as Group
  removeAnchorMeshes(root)
  const bones = bonesByName(root)
  const skeleton = new Skeleton(assets.boneNames.map((name) => bones.get(name)!), assets.boneInverses)
  const headBone = bones.get(HEAD_BONE_NAME)!
  headBone.scale.setScalar(HEAD_SCALE)
  return { root, skeleton, headBone }
}
