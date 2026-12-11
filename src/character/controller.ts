import { Box3, Line3, Matrix4, Quaternion, Vector3 } from 'three'
import type { ExtendedTriangle } from 'three-mesh-bvh'
import type { Collider } from '../physics/collider'
import type { Obstacle } from '../physics/orientedBoxObstacle'
import type { MovementInput } from '../input/keyboard'

export interface CharacterState {
  position: Vector3
  quaternion: Quaternion
  up: Vector3
  horizontalSpeed: number
  inAir: boolean
}

const TICK_SECONDS = 1 / 60
const MAX_FRAME_SECONDS = 0.1
const SUBSTEPS = 3
const MOVE_ACCELERATION = 0.005
const SPRINT_MULTIPLIER = 1.3
const GRAVITY = -0.00981
const JUMP_IMPULSE = 0.15
const WATER_JUMP_IMPULSE = 0.19
const JUMP_GROUND_IGNORE_TICKS = 12
const SHORE_PUSH_TICKS = 8
const SHORE_EXIT_REACH = 1.25
const SHORE_PROBE_AHEAD = 0.3
const MOVING_DAMPING = 0.92
const IDLE_DAMPING = 0.65
const IDLE_DAMPING_BLEND_PER_TICK = 0.05
const FACING_TURN_RATE = 0.18
const FLOOR_MIN_UPWARDNESS = 0.7
const GROUND_PROBE_START = 0.25
const GROUND_PROBE_REACH = 0.12
const GROUND_PROBE_SEAM_NUDGE = 0.01
const LOST_WORLD_RADIUS_FACTOR = 1.5
export const STEP_UP_HEIGHT = 0.3
const STEP_UP_PROBE_AHEAD = 0.12
const STEP_UP_MINIMUM_RISE = 0.02
const STEP_UP_CLEARANCE = 0.01
const STEP_UP_NUDGE_SHARE = 0.5

function tangentDirection(vector: Vector3, up: Vector3) {
  return vector.clone().addScaledVector(up, -vector.dot(up))
}

function perpendicularTo(up: Vector3) {
  const helper = Math.abs(up.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)
  return new Vector3().crossVectors(helper, up).normalize()
}

function reprojectedFacing(facing: Vector3, up: Vector3) {
  const right = new Vector3().crossVectors(facing, up)
  if (right.lengthSq() < 1e-8) return perpendicularTo(up)
  return new Vector3().crossVectors(up, right.normalize()).normalize()
}

export function orientationFrom(facing: Vector3, up: Vector3) {
  const right = new Vector3().crossVectors(facing, up).normalize()
  const back = facing.clone().negate()
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(right, up, back))
}

export function createCharacterController(options: {
  collider: Collider
  spawnPosition: Vector3
  capsuleRadius: number
  capsuleHeight: number
  waterSurfaceRadius?: number
}) {
  const { collider, capsuleRadius, capsuleHeight } = options
  const waterSurfaceRadius = options.waterSurfaceRadius ?? 0
  const spawnPosition = options.spawnPosition.clone()
  const obstacles: Obstacle[] = []

  const position = spawnPosition.clone()
  const previousPosition = spawnPosition.clone()
  const velocity = new Vector3()
  let up = spawnPosition.clone().normalize()
  let facing = perpendicularTo(up)
  let previousFacing = facing.clone()
  let onFloor = false
  let idleDampingBlend = 1
  let groundIgnoreTicks = 0
  let tickAccumulator = 0
  let horizontalSpeed = 0
  let jumpPending = false
  let touchedWallLastTick = false
  let shorePushTicks = 0

  const state: CharacterState = {
    position: position.clone(),
    quaternion: orientationFrom(facing, up),
    up: up.clone(),
    horizontalSpeed: 0,
    inAir: false,
  }

  const capsuleSegment = new Line3()
  const capsuleBounds = new Box3()
  const trianglePoint = new Vector3()
  const capsulePoint = new Vector3()

  function teleport(target: Vector3) {
    position.copy(target)
    previousPosition.copy(target)
    velocity.set(0, 0, 0)
    up = target.clone().normalize()
    facing = reprojectedFacing(facing, up)
    previousFacing.copy(facing)
  }

  function cameraRelativeMovement(input: MovementInput, cameraForward: Vector3) {
    const forward = tangentDirection(cameraForward, up)
    if (forward.lengthSq() < 1e-8) return new Vector3()
    forward.normalize()
    const right = new Vector3().crossVectors(forward, up)
    const movement = forward.multiplyScalar(input.forward).addScaledVector(right, input.right)
    movement.clampLength(0, 1)
    if (input.sprint) movement.multiplyScalar(SPRINT_MULTIPLIER)
    return movement
  }

  function turnFacingToward(direction: Vector3) {
    if (direction.lengthSq() < 1e-8) return
    facing.lerp(direction.clone().normalize(), FACING_TURN_RATE)
    facing = reprojectedFacing(facing, up)
  }

  function pushOutOfObstacles() {
    const push = new Vector3()
    for (const obstacle of obstacles) push.add(obstacle.pushOut(position, capsuleRadius, capsuleHeight))
    position.add(push)
    return push
  }

  function pushCapsuleOutOfGeometry() {
    const obstaclePush = pushOutOfObstacles()
    capsuleSegment.start.copy(position).addScaledVector(up, capsuleRadius)
    capsuleSegment.end.copy(position).addScaledVector(up, capsuleHeight - capsuleRadius)
    capsuleBounds.makeEmpty().expandByPoint(capsuleSegment.start).expandByPoint(capsuleSegment.end)
    capsuleBounds.expandByScalar(capsuleRadius)

    collider.bvh.shapecast({
      intersectsBounds: (box) => box.intersectsBox(capsuleBounds),
      intersectsTriangle: (triangle: ExtendedTriangle) => {
        const distance = triangle.closestPointToSegment(capsuleSegment, trianglePoint, capsulePoint)
        if (distance >= capsuleRadius) return false
        const pushDirection = capsulePoint.sub(trianglePoint).normalize()
        const depth = capsuleRadius - distance
        capsuleSegment.start.addScaledVector(pushDirection, depth)
        capsuleSegment.end.addScaledVector(pushDirection, depth)
        return false
      },
    })

    const resolvedPosition = capsuleSegment.start.clone().addScaledVector(up, -capsuleRadius)
    const correction = floorContactLiftsStraightUp(resolvedPosition.sub(position))
    position.add(correction)
    return correction.add(obstaclePush)
  }

  function floorContactLiftsStraightUp(correction: Vector3) {
    if (correction.lengthSq() < 1e-10) return correction
    const upwardness = correction.clone().normalize().dot(up)
    if (upwardness < FLOOR_MIN_UPWARDNESS) return correction
    return up.clone().multiplyScalar(correction.dot(up))
  }

  function slideAlongContact(correction: Vector3) {
    if (correction.lengthSq() < 1e-10) return
    const contactNormal = correction.clone().normalize()
    const intoSurface = velocity.dot(contactNormal)
    if (intoSurface < 0) velocity.addScaledVector(contactNormal, -intoSurface)
  }

  function isWallContact(correction: Vector3) {
    if (correction.lengthSq() < 1e-10) return false
    return Math.abs(correction.clone().normalize().dot(up)) < FLOOR_MIN_UPWARDNESS
  }

  function wantsToLeaveWater(movement: Vector3) {
    if (position.length() >= waterSurfaceRadius) return false
    if (groundIgnoreTicks > 0) return false
    if (jumpPending) return true
    return shorePushTicks >= SHORE_PUSH_TICKS && hasClimbableShoreAhead(movement)
  }

  function hasClimbableShoreAhead(movement: Vector3) {
    const ahead = tangentDirection(movement, up)
    if (ahead.lengthSq() < 1e-8) return false
    ahead.normalize()
    const probeOrigin = position
      .clone()
      .addScaledVector(ahead, capsuleRadius + SHORE_PROBE_AHEAD)
      .addScaledVector(up, SHORE_EXIT_REACH)
    const hit = collider.raycastFirst(probeOrigin, up.clone().negate(), SHORE_EXIT_REACH)
    if (!hit) return false
    if (Math.abs(hit.normal.dot(up)) < FLOOR_MIN_UPWARDNESS) return false
    if (hit.point.length() < waterSurfaceRadius) return false
    return hasRoomToStandOn(hit.point)
  }

  function hasRoomToStandOn(ledge: Vector3) {
    return collider.raycastFirst(ledge.clone().addScaledVector(up, STEP_UP_CLEARANCE), up, capsuleHeight) === null
  }

  function raycastGroundBelow(feet: Vector3) {
    const down = up.clone().negate()
    const probeOrigin = feet.clone().addScaledVector(up, GROUND_PROBE_START)
    const hit = collider.raycastFirst(probeOrigin, down, GROUND_PROBE_START + GROUND_PROBE_REACH)
    if (hit) return hit
    const sideways = tangentDirection(facing, up).normalize()
    return collider.raycastFirst(probeOrigin.addScaledVector(sideways, GROUND_PROBE_SEAM_NUDGE), down, GROUND_PROBE_START + GROUND_PROBE_REACH)
  }

  function probeGround() {
    if (groundIgnoreTicks > 0) return false
    const hit = raycastGroundBelow(position)
    if (!hit) return false
    const hitUpwardness = Math.abs(hit.normal.dot(up))
    if (hitUpwardness < FLOOR_MIN_UPWARDNESS) return false
    position.copy(hit.point)
    const intoGround = velocity.dot(up)
    if (intoGround < 0) velocity.addScaledVector(up, -intoGround)
    return true
  }

  function stepUpRiseAhead(movement: Vector3) {
    const ahead = tangentDirection(movement, up)
    if (ahead.lengthSq() < 1e-8) return null
    ahead.normalize()
    const probeOrigin = position
      .clone()
      .addScaledVector(ahead, capsuleRadius + STEP_UP_PROBE_AHEAD)
      .addScaledVector(up, STEP_UP_HEIGHT + STEP_UP_CLEARANCE)
    const hit = collider.raycastFirst(probeOrigin, up.clone().negate(), STEP_UP_HEIGHT + STEP_UP_CLEARANCE)
    if (!hit) return null
    if (Math.abs(hit.normal.dot(up)) < FLOOR_MIN_UPWARDNESS) return null
    const rise = hit.point.clone().sub(position).dot(up)
    if (rise < STEP_UP_MINIMUM_RISE || rise > STEP_UP_HEIGHT) return null
    return rise
  }

  function hasHeadroomAfterRise(rise: number) {
    const headTop = position.clone().addScaledVector(up, capsuleHeight)
    return collider.raycastFirst(headTop, up, rise + STEP_UP_CLEARANCE) === null
  }

  function stepUpOntoLedge(movement: Vector3, velocityBeforeContact: Vector3) {
    const rise = stepUpRiseAhead(movement)
    if (rise === null || !hasHeadroomAfterRise(rise)) return false
    const ahead = tangentDirection(movement, up).normalize()
    position.addScaledVector(up, rise + STEP_UP_CLEARANCE).addScaledVector(ahead, capsuleRadius * STEP_UP_NUDGE_SHARE)
    velocity.copy(tangentDirection(velocityBeforeContact, up))
    return true
  }

  function physicsTick(input: MovementInput, cameraForward: Vector3) {
    previousPosition.copy(position)
    previousFacing.copy(facing)
    up = position.clone().normalize()
    facing = reprojectedFacing(facing, up)

    const movement = cameraRelativeMovement(input, cameraForward)
    const isMoving = movement.lengthSq() > 1e-6
    const acceleration = movement.clone().multiplyScalar(MOVE_ACCELERATION)
    if (!onFloor) acceleration.addScaledVector(up, GRAVITY)

    shorePushTicks = isMoving && touchedWallLastTick ? shorePushTicks + 1 : 0
    if (wantsToLeaveWater(movement)) {
      velocity.addScaledVector(up, WATER_JUMP_IMPULSE - Math.max(0, velocity.dot(up)))
      groundIgnoreTicks = JUMP_GROUND_IGNORE_TICKS
      onFloor = false
    }
    if (jumpPending && onFloor) {
      velocity.addScaledVector(up, JUMP_IMPULSE)
      groundIgnoreTicks = JUMP_GROUND_IGNORE_TICKS
      onFloor = false
    }
    jumpPending = false

    velocity.add(acceleration)
    const shouldBrake = onFloor && !isMoving
    idleDampingBlend = shouldBrake ? Math.max(0, idleDampingBlend - IDLE_DAMPING_BLEND_PER_TICK) : 1
    velocity.multiplyScalar(IDLE_DAMPING + (MOVING_DAMPING - IDLE_DAMPING) * idleDampingBlend)
    velocity.clampLength(0, capsuleRadius * 0.9 * SUBSTEPS)

    touchedWallLastTick = false
    const velocityBeforeContact = velocity.clone()
    for (let substep = 0; substep < SUBSTEPS; substep++) {
      position.addScaledVector(velocity, 1 / SUBSTEPS)
      const correction = pushCapsuleOutOfGeometry()
      if (isWallContact(correction)) touchedWallLastTick = true
      slideAlongContact(correction)
    }

    if (onFloor && isMoving && touchedWallLastTick) stepUpOntoLedge(movement, velocityBeforeContact)
    groundIgnoreTicks = Math.max(0, groundIgnoreTicks - 1)
    onFloor = probeGround()

    const horizontalVelocity = tangentDirection(velocity, up)
    horizontalSpeed = horizontalVelocity.length() / TICK_SECONDS
    turnFacingToward(isMoving ? movement : new Vector3())

    if (position.length() > spawnPosition.length() * LOST_WORLD_RADIUS_FACTOR) teleport(spawnPosition)
  }

  function writeInterpolatedState(blend: number) {
    state.position.lerpVectors(previousPosition, position, blend)
    state.up.copy(state.position).normalize()
    const blendedFacing = previousFacing.clone().lerp(facing, blend)
    state.quaternion.copy(orientationFrom(reprojectedFacing(blendedFacing, state.up), state.up))
    state.horizontalSpeed = horizontalSpeed
    state.inAir = !onFloor
  }

  function update(deltaSeconds: number, input: MovementInput, cameraForward: Vector3) {
    if (input.jumpRequested) jumpPending = true
    tickAccumulator += Math.min(deltaSeconds, MAX_FRAME_SECONDS) / TICK_SECONDS
    while (tickAccumulator >= 1) {
      physicsTick(input, cameraForward)
      tickAccumulator -= 1
    }
    writeInterpolatedState(tickAccumulator)
    return state
  }

  return { state, update, teleport, addObstacle: (obstacle: Obstacle) => obstacles.push(obstacle) }
}
