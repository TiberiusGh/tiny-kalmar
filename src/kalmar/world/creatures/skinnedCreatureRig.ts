import {
  AnimationMixer,
  Box3,
  Group,
  MathUtils,
  Quaternion,
  SkinnedMesh,
  Vector3,
  type AnimationAction,
  type AnimationClip,
  type Bone,
  type Material,
  type Texture,
} from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { toonMaterial } from '../../../render/toonMaterial'
import { creatureModel, type CreatureModelName } from './creatureModels'
import type { CreatureRig } from './quadrupedRig'
import type { WandererState } from './wanderer'

export interface GaitClips {
  idle: string | null
  walk: string
  run: string | null
}

export interface SkinnedCreatureSpec {
  model: CreatureModelName
  height: number
  clips: GaitClips
  walkClipSpeed: number
  runSpeedThreshold: number
  neckBone: string
  headBone: string
  footBones: string[]
  grazingNeckAngle: number
  grazingHeadAngle: number
}

const MOVING_SPEED_THRESHOLD = 0.02
const GAIT_BLEND_RATE = 5
const FACING_FORWARD_ALONG_X = Math.PI / 2
const MODEL_SIDEWAYS_AXIS = new Vector3(1, 0, 0)
const MODEL_UP_AXIS = new Vector3(0, 1, 0)

const sharedMaterials = new Map<CreatureModelName, ReturnType<typeof toonMaterial>>()

function coatMaterial(name: CreatureModelName, coat: Texture | null) {
  if (!sharedMaterials.has(name))
    sharedMaterials.set(name, coat ? toonMaterial({ map: coat, variation: 'none' }) : toonMaterial({ vertexColors: true, variation: 'none' }))
  return sharedMaterials.get(name)!
}

function toonedClone(scene: Group, material: Material) {
  const model = clone(scene) as Group
  model.traverse((object) => {
    if (!(object instanceof SkinnedMesh)) return
    object.material = material
    object.castShadow = true
    object.receiveShadow = true
    object.frustumCulled = false
  })
  return model
}

function heightScale(model: Group, height: number) {
  model.updateMatrixWorld(true)
  return height / new Box3().setFromObject(model).getSize(new Vector3()).y
}

const SWEEP_SAMPLES = 12

function sweptBounds(model: Group, walkClip: AnimationClip) {
  const sampler = new AnimationMixer(model)
  sampler.clipAction(walkClip).play()
  const bounds = new Box3()
  for (let sample = 0; sample < SWEEP_SAMPLES; sample++) {
    sampler.setTime((sample / SWEEP_SAMPLES) * walkClip.duration)
    model.updateMatrixWorld(true)
    bounds.union(new Box3().setFromObject(model, true))
  }
  sampler.stopAllAction()
  return bounds
}

function centreOnSweptBody(model: Group, walkClip: AnimationClip) {
  const centre = sweptBounds(model, walkClip).getCenter(new Vector3())
  model.position.set(-centre.x, model.position.y, -centre.z)
}

function standOnGround(model: Group) {
  model.updateMatrixWorld(true)
  model.position.y = -new Box3().setFromObject(model, true).min.y
}

function lowestFootHeight(model: Group, feet: Bone[]) {
  model.updateMatrixWorld(true)
  const inverseParent = model.parent!.matrixWorld.clone().invert()
  return Math.min(...feet.map((foot) => foot.getWorldPosition(new Vector3()).applyMatrix4(inverseParent).y))
}

function bendBone(bone: Bone, modelAxis: Vector3, angle: number, model: Group) {
  if (angle === 0) return
  const boneToModel = model.getWorldQuaternion(new Quaternion()).invert().multiply(bone.getWorldQuaternion(new Quaternion()))
  const localAxis = modelAxis.clone().applyQuaternion(boneToModel.invert())
  bone.quaternion.multiply(new Quaternion().setFromAxisAngle(localAxis, angle))
}

export function createSkinnedCreatureRig(spec: SkinnedCreatureSpec): CreatureRig {
  const { scene, clips, coat } = creatureModel(spec.model)
  const model = toonedClone(scene, coatMaterial(spec.model, coat))
  model.scale.setScalar(heightScale(model, spec.height))
  model.rotation.y = FACING_FORWARD_ALONG_X
  standOnGround(model)
  const root = new Group()
  root.add(model)
  const feet = spec.footBones.map((name) => model.getObjectByName(name) as Bone)
  const restFootHeight = lowestFootHeight(model, feet)
  const restHeight = model.position.y
  const mixer = new AnimationMixer(model)
  const actionOf = (name: string | null): AnimationAction | null => (name ? mixer.clipAction(clips.get(name)!).play() : null)
  const idle = actionOf(spec.clips.idle)
  const walk = actionOf(spec.clips.walk)!
  const run = actionOf(spec.clips.run)
  centreOnSweptBody(model, walk.getClip())
  const neck = model.getObjectByName(spec.neckBone) as Bone
  const head = model.getObjectByName(spec.headBone) as Bone
  const animatedNeck = neck.quaternion.clone()
  const animatedHead = head.quaternion.clone()
  let gaitBlend = 0
  let runBlend = 0

  function restoreAnimatedPose() {
    neck.quaternion.copy(animatedNeck)
    head.quaternion.copy(animatedHead)
  }

  function rememberAnimatedPose() {
    animatedNeck.copy(neck.quaternion)
    animatedHead.copy(head.quaternion)
  }

  function keepLowestFootOnGround() {
    model.position.y = restHeight
    model.position.y = restHeight + restFootHeight - lowestFootHeight(model, feet)
  }

  function blendGaits(state: WandererState, deltaSeconds: number) {
    const rate = Math.min(1, GAIT_BLEND_RATE * deltaSeconds)
    gaitBlend = MathUtils.clamp(gaitBlend + ((state.speed > MOVING_SPEED_THRESHOLD ? 1 : 0) - gaitBlend) * rate, 0, 1)
    runBlend = MathUtils.clamp(runBlend + ((state.speed > spec.runSpeedThreshold ? 1 : 0) - runBlend) * rate, 0, 1)
    const runShare = run ? runBlend : 0
    idle?.setEffectiveWeight(1 - gaitBlend)
    walk.setEffectiveWeight(gaitBlend * (1 - runShare))
    run?.setEffectiveWeight(gaitBlend * runShare)
    const timeScale = Math.max(state.speed, MOVING_SPEED_THRESHOLD) / spec.walkClipSpeed
    walk.setEffectiveTimeScale(timeScale)
    run?.setEffectiveTimeScale(timeScale)
  }

  function poseHead(state: WandererState) {
    model.updateMatrixWorld(true)
    bendBone(neck, MODEL_SIDEWAYS_AXIS, spec.grazingNeckAngle * state.headLowering, model)
    bendBone(neck, MODEL_UP_AXIS, state.headYaw, model)
    neck.updateMatrixWorld(true)
    bendBone(head, MODEL_SIDEWAYS_AXIS, spec.grazingHeadAngle * state.headLowering, model)
  }

  return {
    root,
    pose(state, _elapsedSeconds, deltaSeconds) {
      blendGaits(state, deltaSeconds)
      restoreAnimatedPose()
      mixer.update(deltaSeconds)
      rememberAnimatedPose()
      poseHead(state)
      keepLowestFootOnGround()
    },
  }
}
