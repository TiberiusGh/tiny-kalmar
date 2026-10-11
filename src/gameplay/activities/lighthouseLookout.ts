import { Vector3, type Object3D, type PerspectiveCamera } from 'three'
import type { Planet } from '../../planet/planet'
import { placeDirection } from '../../kalmar/world/places'
import type { InteractionPoint } from '../interactions'
import type { MovementInput } from '../../input/keyboard'

const LOOKOUT_HEIGHT = 8.5
const LOOKOUT_PITCH = -0.45
const MIN_PITCH = -0.9
const MAX_PITCH = 0.1
const AUTO_PAN_RADIANS_PER_SECOND = 0.12
const DRAG_YAW_PER_PIXEL = 0.006
const DRAG_PITCH_PER_PIXEL = 0.004
const INTERACTION_RADIUS = 1.3

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum)
}

function tangentFrame(up: Vector3) {
  const helper = Math.abs(up.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
  const east = new Vector3().crossVectors(helper, up).normalize()
  const north = new Vector3().crossVectors(up, east)
  return { east, north }
}

export function createLighthouseLookout(options: { planet: Planet; avatar: { object: Object3D } }) {
  const towerDirection = placeDirection('Långe Jan fyrtorn')
  const pointers = new Map<number, { x: number; y: number }>()
  let active = false
  let yaw = 0
  let pitch = LOOKOUT_PITCH

  const interactionPoint: InteractionPoint = {
    position: options.planet.surfacePosition(placeDirection('Långe Jan dörr')),
    radius: INTERACTION_RADIUS,
    label: { sv: 'Gå upp i fyren', en: 'Go up the lighthouse' },
    onActivate() {
      if (active) leaveLookout()
      else enterLookout()
    },
  }

  function enterLookout() {
    active = true
    yaw = 0
    pitch = LOOKOUT_PITCH
    options.avatar.object.visible = false
  }

  function leaveLookout() {
    active = false
    pointers.clear()
    options.avatar.object.visible = true
  }

  function onPointerDown(event: PointerEvent) {
    if (!active) return
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  }

  function onPointerMove(event: PointerEvent) {
    if (!active) return
    const previous = pointers.get(event.pointerId)
    if (!previous) return
    yaw -= (event.clientX - previous.x) * DRAG_YAW_PER_PIXEL
    pitch = clamp(pitch - (event.clientY - previous.y) * DRAG_PITCH_PER_PIXEL, MIN_PITCH, MAX_PITCH)
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
  }

  function onPointerEnd(event: PointerEvent) {
    pointers.delete(event.pointerId)
  }

  function onKeyDown(event: KeyboardEvent) {
    if (!active) return
    if (event.key === 'Escape') leaveLookout()
  }

  window.addEventListener('pointerdown', onPointerDown)
  window.addEventListener('pointermove', onPointerMove)
  window.addEventListener('pointerup', onPointerEnd)
  window.addEventListener('pointercancel', onPointerEnd)
  window.addEventListener('keydown', onKeyDown)

  function isWalking(movement: MovementInput) {
    return movement.forward !== 0 || movement.right !== 0 || movement.jumpRequested
  }

  function update(frame: { deltaSeconds: number; movement: MovementInput }) {
    if (!active) return
    if (isWalking(frame.movement)) {
      leaveLookout()
      return
    }
    yaw += AUTO_PAN_RADIANS_PER_SECOND * frame.deltaSeconds
  }

  function applyCamera(camera: PerspectiveCamera) {
    if (!active) return
    const up = towerDirection
    const eye = up.clone().multiplyScalar(options.planet.terrainRadiusAt(up) + LOOKOUT_HEIGHT)
    const { east, north } = tangentFrame(up)
    const horizontal = east.multiplyScalar(Math.cos(yaw)).addScaledVector(north, Math.sin(yaw))
    const view = horizontal.multiplyScalar(Math.cos(pitch)).addScaledVector(up, Math.sin(pitch)).normalize()
    camera.position.copy(eye)
    camera.up.copy(up)
    camera.lookAt(eye.clone().add(view))
    camera.updateMatrixWorld()
  }

  return { interactionPoint, isActive: () => active, update, applyCamera }
}
