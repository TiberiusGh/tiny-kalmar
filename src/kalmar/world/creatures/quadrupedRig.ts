import { Group, MathUtils, Matrix4, Vector3, type BufferGeometry, type Mesh } from 'three'
import { partMesh, type Triple } from './creatureParts'
import type { WandererState } from './wanderer'

export interface CreatureRig {
  root: Group
  pose(state: WandererState, elapsedSeconds: number, deltaSeconds: number): void
}

export interface SeatSpec {
  bodyPitch: number
  bodyDrop: number
  frontLegAngle: number
  rearLegAngle: number
}

export interface QuadrupedSpec {
  body: BufferGeometry
  head: BufferGeometry
  tail: BufferGeometry
  leg: BufferGeometry
  hipHeight: number
  frontHipAlong: number
  rearHipAlong: number
  hipAcross: number
  neckPivot: Triple
  loweredNeckShift: [number, number]
  loweringAngle: number
  walkingHeadPitch: number
  tailPivot: Triple
  tailSwish: { amplitude: number; speed: number }
  seat?: SeatSpec
  swingAmplitude: number
  strideRadiansPerUnit: number
  modelScale: number
}

const WALK_BLEND_RATE = 5
const MUNCH_SPEED = 9
const MUNCH_AMPLITUDE = 0.05
const WALK_NOD_AMPLITUDE = 0.04
const MOVING_SPEED_THRESHOLD = 0.02
const SEAT_BLEND_RATE = 2.5

interface Leg {
  pivot: Group
  swingSign: 1 | -1
  isFront: boolean
}

function legAt(spec: QuadrupedSpec, along: number, across: number, swingSign: 1 | -1, isFront: boolean): Leg {
  const pivot = new Group()
  pivot.position.set(along, spec.hipHeight, across)
  pivot.add(partMesh('leg', spec.leg))
  return { pivot, swingSign, isFront }
}

function createLegs(spec: QuadrupedSpec) {
  return [
    legAt(spec, spec.frontHipAlong, -spec.hipAcross, 1, true),
    legAt(spec, spec.frontHipAlong, spec.hipAcross, -1, true),
    legAt(spec, spec.rearHipAlong, -spec.hipAcross, -1, false),
    legAt(spec, spec.rearHipAlong, spec.hipAcross, 1, false),
  ]
}

function lowestPointBelow(root: Group, legs: Leg[]) {
  root.updateMatrixWorld(true)
  const rootInverse = new Matrix4().copy(root.matrixWorld).invert()
  const vertex = new Vector3()
  let lowest = Infinity
  for (const leg of legs) {
    const mesh = leg.pivot.children[0] as Mesh
    const toRoot = new Matrix4().multiplyMatrices(rootInverse, mesh.matrixWorld)
    const positions = mesh.geometry.getAttribute('position')
    for (let index = 0; index < positions.count; index++) lowest = Math.min(lowest, vertex.fromBufferAttribute(positions, index).applyMatrix4(toRoot).y)
  }
  return lowest
}

export function createQuadrupedRig(spec: QuadrupedSpec): CreatureRig {
  const root = new Group()
  root.scale.setScalar(spec.modelScale)
  const neck = new Group()
  neck.rotation.order = 'YZX'
  neck.add(partMesh('head', spec.head))
  const tail = new Group()
  tail.position.set(...spec.tailPivot)
  tail.add(partMesh('tail', spec.tail))
  const legs = createLegs(spec)
  const frame = new Group()
  frame.add(partMesh('body', spec.body), neck, tail, ...legs.map((leg) => leg.pivot))
  root.add(frame)
  let walkBlend = 0
  let seatBlend = 0

  function seatLegAngle(leg: Leg) {
    if (!spec.seat) return 0
    const worldAngle = leg.isFront ? spec.seat.frontLegAngle : spec.seat.rearLegAngle
    return (worldAngle - spec.seat.bodyPitch) * seatBlend
  }

  function poseFrame() {
    frame.rotation.z = (spec.seat?.bodyPitch ?? 0) * seatBlend
    frame.position.y = -(spec.seat?.bodyDrop ?? 0) * seatBlend
  }

  function keepFeetOnGround() {
    frame.position.y -= Math.min(0, lowestPointBelow(root, legs))
  }

  function poseLegs(phase: number) {
    for (const leg of legs) leg.pivot.rotation.z = Math.sin(phase) * spec.swingAmplitude * walkBlend * (1 - seatBlend) * leg.swingSign + seatLegAngle(leg)
  }

  function poseNeck(state: WandererState, phase: number, elapsedSeconds: number) {
    const lowering = state.headLowering
    const munch = Math.sin(elapsedSeconds * MUNCH_SPEED) * MUNCH_AMPLITUDE * lowering
    const carried = spec.walkingHeadPitch * walkBlend * (1 - lowering)
    const nod = Math.sin(phase * 2) * WALK_NOD_AMPLITUDE * walkBlend
    neck.position.set(spec.neckPivot[0] + spec.loweredNeckShift[0] * lowering, spec.neckPivot[1] + spec.loweredNeckShift[1] * lowering, spec.neckPivot[2])
    const levelled = -(spec.seat?.bodyPitch ?? 0) * seatBlend
    neck.rotation.set(0, state.headYaw, -spec.loweringAngle * lowering + carried + nod + munch + levelled)
  }

  function poseTail(elapsedSeconds: number) {
    tail.rotation.y = Math.sin(elapsedSeconds * spec.tailSwish.speed) * spec.tailSwish.amplitude * (1 + walkBlend * 0.4)
  }

  return {
    root,
    pose(state, elapsedSeconds, deltaSeconds) {
      const isMoving = state.speed > MOVING_SPEED_THRESHOLD ? 1 : 0
      walkBlend = MathUtils.clamp(walkBlend + (isMoving - walkBlend) * Math.min(1, WALK_BLEND_RATE * deltaSeconds), 0, 1)
      const seatTarget = state.activity === 'sitting' ? 1 : 0
      seatBlend = MathUtils.clamp(seatBlend + (seatTarget - seatBlend) * Math.min(1, SEAT_BLEND_RATE * deltaSeconds), 0, 1)
      const phase = state.walkedDistance * spec.strideRadiansPerUnit
      poseFrame()
      poseLegs(phase)
      keepFeetOnGround()
      poseNeck(state, phase, elapsedSeconds)
      poseTail(elapsedSeconds)
    },
  }
}
