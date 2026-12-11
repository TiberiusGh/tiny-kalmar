import { readFileSync, writeFileSync } from 'node:fs'
import {
  AnimationClip,
  AnimationMixer,
  Bone,
  Matrix4,
  Quaternion,
  QuaternionKeyframeTrack,
  SkinnedMesh,
  Vector3,
  VectorKeyframeTrack,
  type Object3D,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'

const TARGET_FILE = 'public/avatar/animations.glb'
const SOURCE_FILE = 'assets/packs/animation-library/Unreal-Godot/UAL1_Standard.glb'
const OUTPUT_FILE = 'public/avatar/library-animations.json'
const REFERENCE_CLIP = 'A_TPose'
const FRAMES_PER_SECOND = 24
const VALUE_PRECISION = 1000
const TARGET_FORWARD = new Vector3(0, 0, 1)

const KEPT_CLIPS: Record<string, string> = {
  Sitting_Idle_Loop: 'SitIdle',
  Jump_Loop: 'JumpAir',
  Dance_Loop: 'Dance',
  Idle_Talking_Loop: 'Talk',
}

const BONE_MAP: [target: string, source: string][] = [
  ['Body', 'pelvis'],
  ['Abdomen', 'spine_01'],
  ['Torso', 'spine_02'],
  ['Chest', 'spine_03'],
  ['Neck', 'neck_01'],
  ['Head', 'Head'],
  ['ShoulderL', 'clavicle_l'],
  ['UpperArmL', 'upperarm_l'],
  ['LowerArmL', 'lowerarm_l'],
  ['WristL', 'hand_l'],
  ['ShoulderR', 'clavicle_r'],
  ['UpperArmR', 'upperarm_r'],
  ['LowerArmR', 'lowerarm_r'],
  ['WristR', 'hand_r'],
  ['UpperLegL', 'thigh_l'],
  ['LowerLegL', 'calf_l'],
  ['UpperLegR', 'thigh_r'],
  ['LowerLegR', 'calf_r'],
]

const FEET: { target: string; shin: string; source: string }[] = [
  { target: 'FootL', shin: 'LowerLegL', source: 'foot_l' },
  { target: 'FootR', shin: 'LowerLegR', source: 'foot_r' },
]

interface Rig {
  root: Object3D
  bones: Map<string, Bone>
  clips: AnimationClip[]
}

async function loadRig(file: string, atBindPose: boolean): Promise<Rig> {
  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  const buffer = readFileSync(file)
  const gltf = await loader.parseAsync(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer, '')
  const bones = new Map<string, Bone>()
  gltf.scene.traverse((object) => {
    if (!(object instanceof SkinnedMesh)) return
    object.skeleton.bones.forEach((bone) => bones.set(bone.name, bone))
    if (atBindPose) object.skeleton.pose()
  })
  gltf.scene.updateMatrixWorld(true)
  return { root: gltf.scene, bones, clips: gltf.animations }
}

function worldQuaternion(object: Object3D) {
  return object.getWorldQuaternion(new Quaternion())
}

function worldPosition(object: Object3D) {
  return object.getWorldPosition(new Vector3())
}

function bone(rig: Rig, name: string) {
  const found = rig.bones.get(name)
  if (!found) throw new Error(`Missing bone ${name}`)
  return found
}

function flatHeading(direction: Vector3) {
  return Math.atan2(direction.x, direction.z)
}

function sourceForward(source: Rig) {
  return worldPosition(bone(source, 'ball_l')).sub(worldPosition(bone(source, 'foot_l')))
}

function poseAt(rig: Rig, clip: AnimationClip, time: number) {
  const mixer = new AnimationMixer(rig.root)
  mixer.clipAction(clip).play()
  mixer.setTime(time)
  rig.root.updateMatrixWorld(true)
  return mixer
}

function sourceSnapshot(source: Rig) {
  const rotations = new Map<string, Quaternion>()
  for (const [, sourceName] of BONE_MAP) rotations.set(sourceName, worldQuaternion(bone(source, sourceName)))
  for (const foot of FEET) rotations.set(foot.source, worldQuaternion(bone(source, foot.source)))
  return { rotations, pelvis: worldPosition(bone(source, 'pelvis')) }
}

interface TargetRest {
  rotations: Map<string, Quaternion>
  bodyPosition: Vector3
  anklesInShins: Map<string, Vector3>
}

function targetRest(target: Rig): TargetRest {
  const rotations = new Map<string, Quaternion>()
  for (const [targetName] of BONE_MAP) rotations.set(targetName, worldQuaternion(bone(target, targetName)))
  for (const foot of FEET) rotations.set(foot.target, worldQuaternion(bone(target, foot.target)))
  const anklesInShins = new Map(
    FEET.map((foot) => [foot.target, worldPosition(bone(target, foot.target)).applyMatrix4(bone(target, foot.shin).matrixWorld.clone().invert())]),
  )
  return { rotations, bodyPosition: worldPosition(bone(target, 'Body')), anklesInShins }
}

function alignedDelta(current: Quaternion, reference: Quaternion, alignment: Quaternion) {
  const delta = current.clone().multiply(reference.clone().invert())
  return alignment.clone().multiply(delta).multiply(alignment.clone().invert())
}

function setWorldRotation(object: Object3D, world: Quaternion) {
  const parentWorld = worldQuaternion(object.parent!)
  object.quaternion.copy(parentWorld.invert().multiply(world))
  object.updateMatrixWorld(true)
}

function setWorldPosition(object: Object3D, world: Vector3) {
  object.position.copy(world.clone().applyMatrix4(object.parent!.matrixWorld.clone().invert()))
  object.updateMatrixWorld(true)
}

interface RetargetContext {
  source: Rig
  target: Rig
  reference: ReturnType<typeof sourceSnapshot>
  rest: TargetRest
  alignment: Quaternion
  heightRatio: number
}

function poseTargetFrame(context: RetargetContext, frame: ReturnType<typeof sourceSnapshot>) {
  const { target, reference, rest, alignment, heightRatio } = context
  const pelvisOffset = frame.pelvis.clone().sub(reference.pelvis).applyQuaternion(alignment).multiplyScalar(heightRatio)
  setWorldPosition(bone(target, 'Body'), rest.bodyPosition.clone().add(pelvisOffset))
  for (const [targetName, sourceName] of BONE_MAP) {
    const delta = alignedDelta(frame.rotations.get(sourceName)!, reference.rotations.get(sourceName)!, alignment)
    setWorldRotation(bone(target, targetName), delta.multiply(rest.rotations.get(targetName)!))
  }
  for (const foot of FEET) {
    const ankle = rest.anklesInShins.get(foot.target)!.clone().applyMatrix4(bone(target, foot.shin).matrixWorld)
    setWorldPosition(bone(target, foot.target), ankle)
    const delta = alignedDelta(frame.rotations.get(foot.source)!, reference.rotations.get(foot.source)!, alignment)
    setWorldRotation(bone(target, foot.target), delta.multiply(rest.rotations.get(foot.target)!))
  }
}

function rounded(values: number[]) {
  return values.map((value) => Math.round(value * VALUE_PRECISION) / VALUE_PRECISION)
}

function animatedTargetBones() {
  return [...BONE_MAP.map(([targetName]) => targetName), ...FEET.map((foot) => foot.target)]
}

function retargetedClip(context: RetargetContext, clip: AnimationClip, name: string) {
  const frameCount = Math.max(2, Math.round(clip.duration * FRAMES_PER_SECOND) + 1)
  const times: number[] = []
  const quaternions = new Map(animatedTargetBones().map((boneName) => [boneName, [] as number[]]))
  const positions = new Map(['Body', ...FEET.map((foot) => foot.target)].map((boneName) => [boneName, [] as number[]]))
  for (let frame = 0; frame < frameCount; frame++) {
    const time = (frame / (frameCount - 1)) * clip.duration
    times.push(time)
    poseAt(context.source, clip, time)
    poseTargetFrame(context, sourceSnapshot(context.source))
    for (const [boneName, values] of quaternions) values.push(...bone(context.target, boneName).quaternion.toArray())
    for (const [boneName, values] of positions) values.push(...bone(context.target, boneName).position.toArray())
  }
  const tracks = [
    ...[...quaternions].map(([boneName, values]) => new QuaternionKeyframeTrack(`${boneName}.quaternion`, times, rounded(values))),
    ...[...positions].map(([boneName, values]) => new VectorKeyframeTrack(`${boneName}.position`, times, rounded(values))),
  ]
  return new AnimationClip(name, clip.duration, tracks)
}

function clipNamed(rig: Rig, name: string) {
  const clip = rig.clips.find((candidate) => candidate.name === name)
  if (!clip) throw new Error(`Missing clip ${name}`)
  return clip
}

async function buildLibraryAnimations() {
  const [source, target] = await Promise.all([loadRig(SOURCE_FILE, false), loadRig(TARGET_FILE, true)])
  const rest = targetRest(target)
  poseAt(source, clipNamed(source, REFERENCE_CLIP), 0)
  const reference = sourceSnapshot(source)
  const alignment = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), flatHeading(TARGET_FORWARD) - flatHeading(sourceForward(source)))
  const heightRatio = rest.bodyPosition.y / reference.pelvis.y
  console.log('alignment degrees', ((2 * Math.acos(alignment.w) * 180) / Math.PI).toFixed(1), 'height ratio', heightRatio.toFixed(3))
  const context: RetargetContext = { source, target, reference, rest, alignment, heightRatio }
  const clips = Object.entries(KEPT_CLIPS).map(([sourceName, name]) => retargetedClip(context, clipNamed(source, sourceName), name))
  writeFileSync(OUTPUT_FILE, JSON.stringify(clips.map((clip) => AnimationClip.toJSON(clip))))
  clips.forEach((clip) => console.log(clip.name, clip.duration.toFixed(2), 's'))
}

await buildLibraryAnimations()
