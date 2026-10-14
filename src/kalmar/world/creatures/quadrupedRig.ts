import { Group, MathUtils, type BufferGeometry } from 'three'
import { partMesh, type Triple } from './creatureParts'
import type { WandererState } from './wanderer'

export interface CreatureRig {
  root: Group
  pose(state: WandererState, elapsedSeconds: number, deltaSeconds: number): void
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
  swingAmplitude: number
  strideRadiansPerUnit: number
  modelScale: number
}

const WALK_BLEND_RATE = 5
const MUNCH_SPEED = 9
const MUNCH_AMPLITUDE = 0.05
const WALK_NOD_AMPLITUDE = 0.04
const MOVING_SPEED_THRESHOLD = 0.02

interface Leg {
  pivot: Group
  swingSign: 1 | -1
}

function legAt(spec: QuadrupedSpec, along: number, across: number, swingSign: 1 | -1): Leg {
  const pivot = new Group()
  pivot.position.set(along, spec.hipHeight, across)
  pivot.add(partMesh('leg', spec.leg))
  return { pivot, swingSign }
}

function createLegs(spec: QuadrupedSpec) {
  return [
    legAt(spec, spec.frontHipAlong, -spec.hipAcross, 1),
    legAt(spec, spec.frontHipAlong, spec.hipAcross, -1),
    legAt(spec, spec.rearHipAlong, -spec.hipAcross, -1),
    legAt(spec, spec.rearHipAlong, spec.hipAcross, 1),
  ]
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
  root.add(partMesh('body', spec.body), neck, tail, ...legs.map((leg) => leg.pivot))
  let walkBlend = 0

  function poseLegs(phase: number) {
    for (const leg of legs) leg.pivot.rotation.z = Math.sin(phase) * spec.swingAmplitude * walkBlend * leg.swingSign
  }

  function poseNeck(state: WandererState, phase: number, elapsedSeconds: number) {
    const lowering = state.headLowering
    const munch = Math.sin(elapsedSeconds * MUNCH_SPEED) * MUNCH_AMPLITUDE * lowering
    const carried = spec.walkingHeadPitch * walkBlend * (1 - lowering)
    const nod = Math.sin(phase * 2) * WALK_NOD_AMPLITUDE * walkBlend
    neck.position.set(spec.neckPivot[0] + spec.loweredNeckShift[0] * lowering, spec.neckPivot[1] + spec.loweredNeckShift[1] * lowering, spec.neckPivot[2])
    neck.rotation.set(0, state.headYaw, -spec.loweringAngle * lowering + carried + nod + munch)
  }

  function poseTail(elapsedSeconds: number) {
    tail.rotation.y = Math.sin(elapsedSeconds * spec.tailSwish.speed) * spec.tailSwish.amplitude * (1 + walkBlend * 0.4)
  }

  return {
    root,
    pose(state, elapsedSeconds, deltaSeconds) {
      const isMoving = state.speed > MOVING_SPEED_THRESHOLD ? 1 : 0
      walkBlend = MathUtils.clamp(walkBlend + (isMoving - walkBlend) * Math.min(1, WALK_BLEND_RATE * deltaSeconds), 0, 1)
      const phase = state.walkedDistance * spec.strideRadiansPerUnit
      poseLegs(phase)
      poseNeck(state, phase, elapsedSeconds)
      poseTail(elapsedSeconds)
    },
  }
}
