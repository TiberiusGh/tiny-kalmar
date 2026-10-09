import { Matrix4, Quaternion, Scene, Vector3 } from 'three'
import type { Avatar } from '../character/avatar'
import { randomOutfit, type Outfit } from '../character/outfit'
import type { Planet } from '../planet/planet'
import type { Footprint } from '../world/props'
import { npcDefinitions, type NpcDefinition } from './content'
import { findPlacement } from './placement'
import { directionAlongLoop, type WalkLoop } from './walkLoop'

export interface Npc {
  definition: NpcDefinition
  position: Vector3
  positionAbove(height: number): Vector3
  update(deltaSeconds: number, attentionPoint: Vector3 | undefined): void
}

const WALK_SPEED = 0.9
const LOOK_AHEAD_RADIANS = 0.02
const TURN_RATE = 6
const HEAD_HEIGHT = 1.4

function perpendicularTo(up: Vector3) {
  const helper = Math.abs(up.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)
  return new Vector3().crossVectors(helper, up).normalize()
}

function tangentDirection(vector: Vector3, up: Vector3) {
  return vector.clone().addScaledVector(up, -vector.dot(up))
}

function reprojectedFacing(facing: Vector3, up: Vector3) {
  const right = new Vector3().crossVectors(facing, up)
  if (right.lengthSq() < 1e-8) return perpendicularTo(up)
  return new Vector3().crossVectors(up, right.normalize()).normalize()
}

function orientationFrom(facing: Vector3, up: Vector3) {
  const right = new Vector3().crossVectors(facing, up).normalize()
  const back = facing.clone().negate()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, up, back))
}

function hashText(text: string) {
  let hash = 2166136261
  for (let index = 0; index < text.length; index++) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619)
  return hash >>> 0
}

function seededRandom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

function seededOutfit(seedText: string): Outfit {
  const originalRandom = Math.random
  // randomOutfit takes no seed, so swap Math.random to keep each NPC's look stable across reloads
  Math.random = seededRandom(hashText(seedText))
  try {
    return randomOutfit()
  } finally {
    Math.random = originalRandom
  }
}

function createNpc(options: {
  definition: NpcDefinition
  startDirection: Vector3
  walkLoop: WalkLoop | undefined
  planet: Planet
  avatar: Avatar
}): Npc {
  const { definition, startDirection, walkLoop, planet, avatar } = options
  const position = planet.surfacePosition(startDirection)
  const up = position.clone().normalize()
  const idleFacing = perpendicularTo(up).applyAxisAngle(up, definition.facingYaw)
  let facing = idleFacing.clone()
  let angleAlongLoop = 0

  function advanceAlongLoop(loop: WalkLoop, deltaSeconds: number) {
    angleAlongLoop += (WALK_SPEED / planet.radius) * deltaSeconds
    position.copy(planet.surfacePosition(directionAlongLoop(loop, angleAlongLoop)))
    const aheadPosition = planet.surfacePosition(directionAlongLoop(loop, angleAlongLoop + LOOK_AHEAD_RADIANS))
    return aheadPosition.sub(position)
  }

  function targetFacingToward(point: Vector3) {
    return tangentDirection(point.clone().sub(position), up)
  }

  function turnToward(targetFacing: Vector3, deltaSeconds: number) {
    if (targetFacing.lengthSq() < 1e-8) return
    facing.lerp(targetFacing.normalize(), 1 - Math.exp(-TURN_RATE * deltaSeconds))
    facing = reprojectedFacing(facing, up)
  }

  function applyTransform(deltaSeconds: number, horizontalSpeed: number) {
    avatar.object.position.copy(position)
    avatar.object.quaternion.copy(orientationFrom(facing, up))
    avatar.update({ deltaSeconds, horizontalSpeed, inAir: false })
  }

  function update(deltaSeconds: number, attentionPoint: Vector3 | undefined) {
    if (attentionPoint) {
      turnToward(targetFacingToward(attentionPoint), deltaSeconds)
      return applyTransform(deltaSeconds, 0)
    }
    if (walkLoop) {
      const heading = advanceAlongLoop(walkLoop, deltaSeconds)
      up.copy(position).normalize()
      turnToward(tangentDirection(heading, up), deltaSeconds)
      return applyTransform(deltaSeconds, WALK_SPEED)
    }
    turnToward(idleFacing, deltaSeconds)
    applyTransform(deltaSeconds, 0)
  }

  function positionAbove(height: number) {
    return position.clone().addScaledVector(up, height)
  }

  applyTransform(0, 0)
  return { definition, position, positionAbove, update }
}

export function npcHeadPosition(npc: Npc) {
  return npc.positionAbove(HEAD_HEIGHT)
}

export function createNpcs(options: {
  scene: Scene
  planet: Planet
  footprints: Footprint[]
  createAvatar: (outfit: Outfit) => Avatar
}) {
  const { scene, planet, footprints, createAvatar } = options
  const claimedPositions: Vector3[] = []

  return npcDefinitions.map((definition) => {
    const placement = findPlacement({ definition, planet, footprints, claimedPositions })
    const avatar = createAvatar(seededOutfit(definition.id))
    scene.add(avatar.object)
    const startDirection = placement.walkLoop ? placement.walkLoop.waypoints[0] : placement.direction
    return createNpc({ definition, startDirection, walkLoop: placement.walkLoop, planet, avatar })
  })
}
