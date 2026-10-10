import {
  BoxGeometry,
  CapsuleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  SphereGeometry,
  type BufferGeometry,
  type MeshToonMaterial,
} from 'three'
import { toonMaterial } from '../render/toonMaterial'
import type { Outfit } from './outfit'

export interface AvatarMotion {
  deltaSeconds: number
  horizontalSpeed: number
  inAir: boolean
}

export interface Avatar {
  object: Group
  setOutfit(outfit: Outfit): void
  update(motion: AvatarMotion): void
  dispose(): void
}

const JOINT_NAMES = ['hips', 'torso', 'head', 'rightArm', 'leftArm', 'rightLeg', 'leftLeg'] as const
type JointName = (typeof JOINT_NAMES)[number]

interface JointRotation {
  x: number
  y: number
  z: number
}

interface Pose {
  hipsLift: number
  joints: Record<JointName, JointRotation>
}

type Clip = (pose: Pose, phase: number, timeSeconds: number) => void

interface ClipWeights {
  idle: number
  run: number
  sprint: number
  air: number
  afk: number
}

const HIPS_HEIGHT = 0.3
const TORSO_HEIGHT = 0.28
const HEAD_CENTER_HEIGHT = 0.2
const STRIDE_LENGTH = 0.9
const IDLE_SPEED = 1.0
const SPRINT_START_SPEED = 3.6
const SPRINT_RAMP_SPEED = 0.6
const AFK_AFTER_SECONDS = 30
const STILL_SPEED = 0.1
const FAST_SMOOTHING = 0.1
const SLOW_SMOOTHING = 0.05
const LANDING_SQUASH_SECONDS = 0.25
const LANDING_SQUASH_DEPTH = 0.16

const geometry = {
  head: new SphereGeometry(0.23, 16, 12),
  eye: new SphereGeometry(0.032, 8, 6),
  torso: new BoxGeometry(0.3, TORSO_HEIGHT, 0.2),
  pelvis: new BoxGeometry(0.28, 0.12, 0.19),
  arm: new CapsuleGeometry(0.05, 0.1, 3, 8),
  hand: new SphereGeometry(0.055, 8, 6),
  leg: new CylinderGeometry(0.065, 0.06, 0.24, 8),
  shoe: new BoxGeometry(0.12, 0.07, 0.18),
  strap: new BoxGeometry(0.045, 0.42, 0.215),
  bag: new BoxGeometry(0.2, 0.17, 0.08),
  bagFlap: new BoxGeometry(0.21, 0.06, 0.09),
  hairCap: new SphereGeometry(0.25, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.45),
  hairBlob: new SphereGeometry(0.16, 10, 8),
  hairBun: new SphereGeometry(0.09, 10, 8),
  hairSpike: new ConeGeometry(0.06, 0.18, 6),
  hairCurtain: new BoxGeometry(0.4, 0.36, 0.1),
  afro: new SphereGeometry(0.27, 14, 10),
  hatDome: new SphereGeometry(0.265, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.42),
  pompom: new SphereGeometry(0.06, 8, 6),
  capBrim: new BoxGeometry(0.26, 0.02, 0.16),
  topHatTube: new CylinderGeometry(0.14, 0.14, 0.22, 12),
  topHatBrim: new CylinderGeometry(0.26, 0.26, 0.02, 14),
}

const materialsByColor = new Map<string, MeshToonMaterial>()

function colorMaterial(color: string) {
  const cachedMaterial = materialsByColor.get(color)
  if (cachedMaterial) return cachedMaterial
  const material = toonMaterial({ color, variation: 'none' })
  materialsByColor.set(color, material)
  return material
}

function meshAt(bufferGeometry: BufferGeometry, material: MeshToonMaterial, x = 0, y = 0, z = 0) {
  const mesh = new Mesh(bufferGeometry, material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  return mesh
}

function pivotAt(x: number, y: number, z = 0) {
  const pivot = new Group()
  pivot.position.set(x, y, z)
  return pivot
}

function hairCap(material: MeshToonMaterial) {
  return meshAt(geometry.hairCap, material)
}

function buzzHair(material: MeshToonMaterial) {
  return [hairCap(material)]
}

function messyHair(material: MeshToonMaterial) {
  const sideTuft = meshAt(geometry.hairBun, material, 0.2, 0.05, 0.02)
  const otherSideTuft = meshAt(geometry.hairBun, material, -0.2, 0.05, 0.02)
  return [hairCap(material), meshAt(geometry.hairBlob, material, 0, 0.02, 0.12), sideTuft, otherSideTuft]
}

function spikyHair(material: MeshToonMaterial) {
  const spikePlacements = [
    { x: 0, y: 0.26, z: 0, tiltX: 0, tiltZ: 0 },
    { x: 0.11, y: 0.22, z: 0.02, tiltX: 0, tiltZ: -0.6 },
    { x: -0.11, y: 0.22, z: 0.02, tiltX: 0, tiltZ: 0.6 },
    { x: 0, y: 0.22, z: -0.1, tiltX: -0.6, tiltZ: 0 },
    { x: 0, y: 0.22, z: 0.11, tiltX: 0.6, tiltZ: 0 },
  ]
  const spikes = spikePlacements.map((placement) => {
    const spike = meshAt(geometry.hairSpike, material, placement.x, placement.y, placement.z)
    spike.rotation.set(placement.tiltX, 0, placement.tiltZ)
    return spike
  })
  return [hairCap(material), ...spikes]
}

function bunHair(material: MeshToonMaterial) {
  return [hairCap(material), meshAt(geometry.hairBun, material, 0, 0.27, 0.03)]
}

function longHair(material: MeshToonMaterial) {
  return [hairCap(material), meshAt(geometry.hairCurtain, material, 0, -0.1, 0.16)]
}

function afroHair(material: MeshToonMaterial) {
  return [meshAt(geometry.afro, material, 0, 0.1, 0.09)]
}

const HAIR_BUILDERS = [buzzHair, messyHair, spikyHair, bunHair, longHair, afroHair]

function noHat() {
  return []
}

function beanieHat() {
  const material = colorMaterial('#d94f4f')
  return [meshAt(geometry.hatDome, material, 0, 0.02), meshAt(geometry.pompom, material, 0, 0.3)]
}

function capHat() {
  const material = colorMaterial('#3f7fd9')
  return [meshAt(geometry.hatDome, material, 0, 0.02), meshAt(geometry.capBrim, material, 0, 0.085, -0.27)]
}

function topHat() {
  const material = colorMaterial('#2a2a33')
  return [meshAt(geometry.topHatTube, material, 0, 0.32), meshAt(geometry.topHatBrim, material, 0, 0.215)]
}

const HAT_BUILDERS = [noHat, beanieHat, capHat, topHat]

function createPose(): Pose {
  const joints = {} as Record<JointName, JointRotation>
  JOINT_NAMES.forEach((name) => {
    joints[name] = { x: 0, y: 0, z: 0 }
  })
  return { hipsLift: 0, joints }
}

function resetPose(pose: Pose) {
  pose.hipsLift = 0
  JOINT_NAMES.forEach((name) => setJoint(pose, name, 0, 0, 0))
}

function setJoint(pose: Pose, name: JointName, x: number, y = 0, z = 0) {
  const joint = pose.joints[name]
  joint.x = x
  joint.y = y
  joint.z = z
}

function addToJoint(pose: Pose, name: JointName, x: number, y = 0, z = 0) {
  const joint = pose.joints[name]
  joint.x += x
  joint.y += y
  joint.z += z
}

function idleClip(pose: Pose, _phase: number, timeSeconds: number) {
  const breath = Math.sin(timeSeconds * 2)
  resetPose(pose)
  pose.hipsLift = breath * 0.006
  setJoint(pose, 'torso', breath * 0.02, 0, Math.sin(timeSeconds * 0.8) * 0.02)
  setJoint(pose, 'head', Math.sin(timeSeconds * 1.3) * 0.03, Math.sin(timeSeconds * 0.7) * 0.15)
  setJoint(pose, 'rightArm', Math.sin(timeSeconds * 2 + 1) * 0.03, 0, 0.08 + breath * 0.02)
  setJoint(pose, 'leftArm', Math.sin(timeSeconds * 2 + 2) * 0.03, 0, -0.08 - breath * 0.02)
}

function locomotionClip(options: { legSwing: number; armSwing: number; lean: number; bob: number }): Clip {
  return (pose, phase) => {
    const swing = Math.sin(phase)
    resetPose(pose)
    pose.hipsLift = Math.abs(Math.cos(phase)) * options.bob
    setJoint(pose, 'torso', options.lean, swing * 0.15)
    setJoint(pose, 'head', -options.lean * 0.7)
    setJoint(pose, 'rightLeg', swing * options.legSwing)
    setJoint(pose, 'leftLeg', -swing * options.legSwing)
    setJoint(pose, 'rightArm', -swing * options.armSwing, 0, 0.1)
    setJoint(pose, 'leftArm', swing * options.armSwing, 0, -0.1)
  }
}

const runClip = locomotionClip({ legSwing: 0.9, armSwing: 0.9, lean: -0.15, bob: 0.04 })
const sprintClip = locomotionClip({ legSwing: 1.2, armSwing: 1.3, lean: -0.35, bob: 0.06 })

function airClip(pose: Pose, _phase: number, timeSeconds: number) {
  const flutter = Math.sin(timeSeconds * 8) * 0.1
  resetPose(pose)
  setJoint(pose, 'torso', -0.05)
  setJoint(pose, 'rightArm', 2.6 + flutter, 0, 0.5)
  setJoint(pose, 'leftArm', 2.6 - flutter, 0, -0.5)
  setJoint(pose, 'rightLeg', 0.6 + flutter)
  setJoint(pose, 'leftLeg', 0.2 - flutter)
}

function afkClip(pose: Pose, phase: number, timeSeconds: number) {
  const stretch = Math.max(0, Math.sin(timeSeconds * 0.8)) ** 2
  idleClip(pose, phase, timeSeconds)
  addToJoint(pose, 'head', Math.sin(timeSeconds * 0.5) * 0.15, Math.sin(timeSeconds * 0.8 + 1.5) * 0.7)
  addToJoint(pose, 'torso', stretch * 0.12)
  addToJoint(pose, 'rightArm', stretch * 2.8, 0, stretch * 0.3)
  addToJoint(pose, 'leftArm', stretch * 2.8, 0, -stretch * 0.3)
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

function approach(current: number, target: number, smoothing: number, deltaSeconds: number) {
  return current + (target - current) * (1 - Math.pow(1 - smoothing, deltaSeconds * 60))
}

function targetWeights(options: { speed: number; inAir: boolean; afkActive: boolean }): ClipWeights {
  const idle = 1 - clamp01(options.speed / IDLE_SPEED)
  const sprintShare = clamp01((options.speed - SPRINT_START_SPEED) / SPRINT_RAMP_SPEED)
  return {
    idle,
    run: (1 - sprintShare) * (1 - idle),
    sprint: sprintShare * (1 - idle),
    air: options.inAir ? 1 : 0,
    afk: options.afkActive ? 1 : 0,
  }
}

function smoothedWeights(current: ClipWeights, target: ClipWeights, deltaSeconds: number) {
  current.idle = approach(current.idle, target.idle, FAST_SMOOTHING, deltaSeconds)
  current.run = approach(current.run, target.run, FAST_SMOOTHING, deltaSeconds)
  current.air = approach(current.air, target.air, FAST_SMOOTHING, deltaSeconds)
  current.sprint = approach(current.sprint, target.sprint, SLOW_SMOOTHING, deltaSeconds)
  current.afk = approach(current.afk, target.afk, SLOW_SMOOTHING, deltaSeconds)
}

function effectiveWeights(smoothed: ClipWeights): ClipWeights {
  const locomotionScale = (1 - smoothed.air) * (1 - smoothed.afk)
  const weights = {
    idle: smoothed.idle * locomotionScale,
    run: smoothed.run * locomotionScale,
    sprint: smoothed.sprint * locomotionScale,
    air: smoothed.air * (1 - smoothed.afk),
    afk: smoothed.afk,
  }
  const total = weights.idle + weights.run + weights.sprint + weights.air + weights.afk
  if (total < 1e-4) return { idle: 1, run: 0, sprint: 0, air: 0, afk: 0 }
  return {
    idle: weights.idle / total,
    run: weights.run / total,
    sprint: weights.sprint / total,
    air: weights.air / total,
    afk: weights.afk / total,
  }
}

function addWeightedPose(blended: Pose, pose: Pose, weight: number) {
  if (weight === 0) return
  blended.hipsLift += pose.hipsLift * weight
  JOINT_NAMES.forEach((name) => addToJoint(blended, name, pose.joints[name].x * weight, pose.joints[name].y * weight, pose.joints[name].z * weight))
}

function clearChildren(parent: Group) {
  parent.remove(...parent.children)
}

export function createAvatar(outfit: Outfit): Avatar {
  const object = new Group()
  const body = new Group()
  object.add(body)

  const eyeMaterial = colorMaterial('#2b2233')
  const strapMaterial = colorMaterial('#6e4527')
  const bagMaterial = colorMaterial('#8a5a35')

  const hips = pivotAt(0, HIPS_HEIGHT)
  const torso = pivotAt(0, 0.05)
  const head = pivotAt(0, TORSO_HEIGHT + 0.02)
  const rightArm = pivotAt(0.19, TORSO_HEIGHT - 0.03)
  const leftArm = pivotAt(-0.19, TORSO_HEIGHT - 0.03)
  const rightLeg = pivotAt(0.08, 0)
  const leftLeg = pivotAt(-0.08, 0)
  const hair = new Group()
  const hat = new Group()
  const joints: Record<JointName, Group> = { hips, torso, head, rightArm, leftArm, rightLeg, leftLeg }

  const skinMeshes = [
    meshAt(geometry.head, colorMaterial(outfit.skinColor), 0, HEAD_CENTER_HEIGHT),
    meshAt(geometry.hand, colorMaterial(outfit.skinColor), 0, -0.22),
    meshAt(geometry.hand, colorMaterial(outfit.skinColor), 0, -0.22),
  ]
  const shirtMeshes = [
    meshAt(geometry.torso, colorMaterial(outfit.shirtColor), 0, TORSO_HEIGHT / 2),
    meshAt(geometry.arm, colorMaterial(outfit.shirtColor), 0, -0.1),
    meshAt(geometry.arm, colorMaterial(outfit.shirtColor), 0, -0.1),
  ]
  const pantsMeshes = [
    meshAt(geometry.pelvis, colorMaterial(outfit.pantsColor)),
    meshAt(geometry.leg, colorMaterial(outfit.pantsColor), 0, -0.12),
    meshAt(geometry.leg, colorMaterial(outfit.pantsColor), 0, -0.12),
  ]
  const shoeMeshes = [
    meshAt(geometry.shoe, colorMaterial(outfit.shoeColor), 0, -0.265, -0.03),
    meshAt(geometry.shoe, colorMaterial(outfit.shoeColor), 0, -0.265, -0.03),
  ]

  const strap = meshAt(geometry.strap, strapMaterial, 0, TORSO_HEIGHT / 2)
  strap.rotation.z = 0.75
  const bag = meshAt(geometry.bag, bagMaterial, 0.14, 0.06, 0.14)
  const bagFlap = meshAt(geometry.bagFlap, strapMaterial, 0.14, 0.135, 0.14)
  const eyes = [meshAt(geometry.eye, eyeMaterial, 0.085, HEAD_CENTER_HEIGHT - 0.02, -0.205), meshAt(geometry.eye, eyeMaterial, -0.085, HEAD_CENTER_HEIGHT - 0.02, -0.205)]

  const [headMesh, rightHand, leftHand] = skinMeshes
  const [torsoMesh, rightSleeve, leftSleeve] = shirtMeshes
  const [pelvisMesh, rightLegMesh, leftLegMesh] = pantsMeshes
  const [rightShoe, leftShoe] = shoeMeshes
  hair.position.y = HEAD_CENTER_HEIGHT
  hat.position.y = HEAD_CENTER_HEIGHT

  body.add(hips)
  hips.add(pelvisMesh, torso, rightLeg, leftLeg)
  torso.add(torsoMesh, strap, bag, bagFlap, head, rightArm, leftArm)
  head.add(headMesh, ...eyes, hair, hat)
  rightArm.add(rightSleeve, rightHand)
  leftArm.add(leftSleeve, leftHand)
  rightLeg.add(rightLegMesh, rightShoe)
  leftLeg.add(leftLegMesh, leftShoe)

  function paint(meshes: Mesh[], color: string) {
    meshes.forEach((mesh) => {
      mesh.material = colorMaterial(color)
    })
  }

  function fillGroup(group: Group, meshes: Mesh[]) {
    clearChildren(group)
    if (meshes.length === 0) return
    group.add(...meshes)
  }

  function setOutfit(newOutfit: Outfit) {
    const buildHair = HAIR_BUILDERS[newOutfit.hairStyle] ?? buzzHair
    const buildHat = HAT_BUILDERS[newOutfit.hatStyle] ?? noHat
    paint(skinMeshes, newOutfit.skinColor)
    paint(shirtMeshes, newOutfit.shirtColor)
    paint(pantsMeshes, newOutfit.pantsColor)
    paint(shoeMeshes, newOutfit.shoeColor)
    fillGroup(hair, buildHair(colorMaterial(newOutfit.hairColor)))
    fillGroup(hat, buildHat())
  }

  setOutfit(outfit)

  const clipPoses = { idle: createPose(), run: createPose(), sprint: createPose(), air: createPose(), afk: createPose() }
  const blendedPose = createPose()
  const smoothed: ClipWeights = { idle: 1, run: 0, sprint: 0, air: 0, afk: 0 }
  let timeSeconds = Math.random() * 100
  let locomotionPhase = 0
  let stillSeconds = 0
  let wasInAir = false
  let landingSeconds = LANDING_SQUASH_SECONDS

  function trackStillness(motion: AvatarMotion) {
    const isStill = motion.horizontalSpeed < STILL_SPEED && !motion.inAir
    stillSeconds = isStill ? stillSeconds + motion.deltaSeconds : 0
  }

  function advanceLocomotionPhase(motion: AvatarMotion) {
    if (motion.inAir) return
    locomotionPhase += (motion.horizontalSpeed * motion.deltaSeconds * Math.PI * 2) / STRIDE_LENGTH
  }

  function trackLanding(motion: AvatarMotion) {
    if (wasInAir && !motion.inAir) landingSeconds = 0
    wasInAir = motion.inAir
    landingSeconds = Math.min(LANDING_SQUASH_SECONDS, landingSeconds + motion.deltaSeconds)
  }

  function applySquash() {
    const squash = Math.sin((landingSeconds / LANDING_SQUASH_SECONDS) * Math.PI) * LANDING_SQUASH_DEPTH
    body.scale.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5)
  }

  function blendClips(weights: ClipWeights) {
    idleClip(clipPoses.idle, locomotionPhase, timeSeconds)
    runClip(clipPoses.run, locomotionPhase, timeSeconds)
    sprintClip(clipPoses.sprint, locomotionPhase, timeSeconds)
    airClip(clipPoses.air, locomotionPhase, timeSeconds)
    afkClip(clipPoses.afk, locomotionPhase, timeSeconds)
    resetPose(blendedPose)
    addWeightedPose(blendedPose, clipPoses.idle, weights.idle)
    addWeightedPose(blendedPose, clipPoses.run, weights.run)
    addWeightedPose(blendedPose, clipPoses.sprint, weights.sprint)
    addWeightedPose(blendedPose, clipPoses.air, weights.air)
    addWeightedPose(blendedPose, clipPoses.afk, weights.afk)
  }

  function applyBlendedPose() {
    JOINT_NAMES.forEach((name) => {
      const rotation = blendedPose.joints[name]
      joints[name].rotation.set(rotation.x, rotation.y, rotation.z)
    })
    hips.position.y = HIPS_HEIGHT + blendedPose.hipsLift
  }

  function update(motion: AvatarMotion) {
    timeSeconds += motion.deltaSeconds
    trackStillness(motion)
    advanceLocomotionPhase(motion)
    trackLanding(motion)
    const target = targetWeights({ speed: motion.horizontalSpeed, inAir: motion.inAir, afkActive: stillSeconds > AFK_AFTER_SECONDS })
    smoothedWeights(smoothed, target, motion.deltaSeconds)
    blendClips(effectiveWeights(smoothed))
    applyBlendedPose()
    applySquash()
  }

  function dispose() {
    object.removeFromParent()
  }

  return { object, setOutfit, update, dispose }
}
