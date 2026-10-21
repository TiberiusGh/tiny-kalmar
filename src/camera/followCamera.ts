import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import type { Collider } from '../physics/collider'
import type { CharacterState } from '../character/controller'

const TARGET_HEIGHT = 0.85
const DEFAULT_RADIUS = 2.6
const MIN_RADIUS = 1.8
const MAX_RADIUS = 9
const DEFAULT_PITCH = 0.18
const MIN_PITCH = -0.15
const MAX_PITCH = 1.2
const DRAG_SENSITIVITY = 0.005
const AUTO_CENTER_DELAY_SECONDS = 1.5
const AUTO_CENTER_RATE = 0.025
const POSITION_SMOOTHING = 0.18
const UP_SMOOTHING = 0.1
const COLLISION_MARGIN = 0.85

function frameRateIndependent(rate: number, deltaSeconds: number) {
  return 1 - Math.pow(1 - rate, deltaSeconds * 60)
}

function reprojectOntoTangentPlane(vector: Vector3, up: Vector3) {
  const projected = vector.clone().addScaledVector(up, -vector.dot(up))
  if (projected.lengthSq() < 1e-8) return null
  return projected.normalize()
}

export function createFollowCamera(camera: PerspectiveCamera, collider: Collider, element: HTMLElement) {
  let cameraBack = new Vector3(0, 0, 1)
  let pitch = DEFAULT_PITCH
  let desiredRadius = DEFAULT_RADIUS
  let secondsSinceDrag = Infinity
  let isDragging = false
  let hasInitialized = false
  const smoothedPosition = new Vector3()
  const smoothedUp = new Vector3(0, 1, 0)
  const target = new Vector3()

  let pendingYaw = 0
  let pendingPitch = 0

  function orbit(deltaX: number, deltaY: number) {
    pendingYaw -= deltaX * DRAG_SENSITIVITY
    pendingPitch += deltaY * DRAG_SENSITIVITY
    secondsSinceDrag = 0
  }

  function turn(yawRadians: number) {
    pendingYaw += yawRadians
  }

  function zoom(radiusDelta: number) {
    desiredRadius = MathUtils.clamp(desiredRadius + radiusDelta, MIN_RADIUS, MAX_RADIUS)
  }

  element.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch') return
    isDragging = true
    element.setPointerCapture(event.pointerId)
  })
  element.addEventListener('pointerup', (event) => {
    if (event.pointerType === 'touch') return
    isDragging = false
    element.releasePointerCapture(event.pointerId)
  })
  element.addEventListener('pointermove', (event) => {
    if (!isDragging) return
    orbit(event.movementX, event.movementY)
  })
  element.addEventListener(
    'wheel',
    (event) => zoom(event.deltaY * 0.005),
    { passive: true },
  )

  function characterFacing(character: CharacterState) {
    return new Vector3(0, 0, -1).applyQuaternion(character.quaternion)
  }

  function applyDragAndAutoCenter(character: CharacterState, deltaSeconds: number) {
    cameraBack.applyAxisAngle(character.up, pendingYaw)
    pitch = MathUtils.clamp(pitch + pendingPitch, MIN_PITCH, MAX_PITCH)
    pendingYaw = 0
    pendingPitch = 0
    secondsSinceDrag += deltaSeconds

    const isMoving = character.horizontalSpeed > 0.5
    if (!isMoving || secondsSinceDrag < AUTO_CENTER_DELAY_SECONDS) return
    const behindCharacter = characterFacing(character).negate()
    cameraBack.lerp(behindCharacter, frameRateIndependent(AUTO_CENTER_RATE, deltaSeconds))
    pitch = MathUtils.lerp(pitch, DEFAULT_PITCH, frameRateIndependent(AUTO_CENTER_RATE, deltaSeconds))
  }

  function collisionLimitedRadius(desiredDirection: Vector3) {
    const hit = collider.raycastFirst(target, desiredDirection, desiredRadius)
    if (!hit) return desiredRadius
    return Math.max(0.6, hit.distance * COLLISION_MARGIN)
  }

  function orbitDirection(up: Vector3, orbitPitch: number) {
    return cameraBack.clone().multiplyScalar(Math.cos(orbitPitch)).addScaledVector(up, Math.sin(orbitPitch)).normalize()
  }

  function unobstructedCameraPosition(up: Vector3) {
    const candidatePitches = [pitch, pitch + 0.35, pitch + 0.7].map((candidate) => Math.min(candidate, MAX_PITCH))
    const candidates = candidatePitches.map((candidatePitch) => {
      const direction = orbitDirection(up, candidatePitch)
      return { direction, radius: collisionLimitedRadius(direction) }
    })
    const firstClearView = candidates.find((candidate) => candidate.radius >= desiredRadius * 0.7)
    const chosen = firstClearView ?? candidates.reduce((best, candidate) => (candidate.radius > best.radius ? candidate : best))
    return target.clone().addScaledVector(chosen.direction, chosen.radius)
  }

  function pullInFrontOfObstacles() {
    const offset = smoothedPosition.clone().sub(target)
    const distance = offset.length()
    if (distance < 1e-4) return
    const hit = collider.raycastFirst(target, offset.divideScalar(distance), distance)
    if (!hit) return
    smoothedPosition.copy(target).addScaledVector(offset, Math.max(0.6, hit.distance * COLLISION_MARGIN))
  }

  function update(character: CharacterState, deltaSeconds: number) {
    if (!hasInitialized) cameraBack = characterFacing(character).negate()
    cameraBack = reprojectOntoTangentPlane(cameraBack, character.up) ?? cameraBack
    applyDragAndAutoCenter(character, deltaSeconds)
    cameraBack = reprojectOntoTangentPlane(cameraBack, character.up) ?? cameraBack

    target.copy(character.position).addScaledVector(character.up, TARGET_HEIGHT)
    const desiredPosition = unobstructedCameraPosition(character.up)

    if (!hasInitialized) {
      smoothedPosition.copy(desiredPosition)
      smoothedUp.copy(character.up)
      hasInitialized = true
    }
    smoothedPosition.lerp(desiredPosition, frameRateIndependent(POSITION_SMOOTHING, deltaSeconds))
    smoothedUp.lerp(character.up, frameRateIndependent(UP_SMOOTHING, deltaSeconds)).normalize()
    pullInFrontOfObstacles()

    camera.position.copy(smoothedPosition)
    camera.up.copy(smoothedUp)
    camera.lookAt(target)
  }

  function forward() {
    return target.clone().sub(camera.position).normalize()
  }

  function heading() {
    return cameraBack.clone().negate()
  }

  return { update, forward, heading, orbit, zoom, turn }
}
