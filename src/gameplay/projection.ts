import { Vector3, type PerspectiveCamera } from 'three'

export interface ScreenPoint {
  x: number
  y: number
  isVisible: boolean
}

const MIN_PLANET_FACING_DOT = 0.2
const MAX_VISIBLE_DISTANCE = 25
const OFFSCREEN_MARGIN = 1.2

let isLineOfSightBlocked: (from: Vector3, to: Vector3) => boolean = () => false

export function useLineOfSightTest(test: (from: Vector3, to: Vector3) => boolean) {
  isLineOfSightBlocked = test
}

const projected = new Vector3()
const worldDirection = new Vector3()
const cameraDirection = new Vector3()

function isOnNearSideOfPlanet(worldPosition: Vector3, camera: PerspectiveCamera) {
  worldDirection.copy(worldPosition).normalize()
  cameraDirection.copy(camera.position).normalize()
  return worldDirection.dot(cameraDirection) >= MIN_PLANET_FACING_DOT
}

export function projectToScreen(worldPosition: Vector3, camera: PerspectiveCamera): ScreenPoint {
  const hidden = { x: 0, y: 0, isVisible: false }
  if (!isOnNearSideOfPlanet(worldPosition, camera)) return hidden
  if (worldPosition.distanceTo(camera.position) > MAX_VISIBLE_DISTANCE) return hidden
  if (isLineOfSightBlocked(camera.position, worldPosition)) return hidden

  projected.copy(worldPosition).project(camera)
  if (projected.z > 1) return hidden
  if (Math.abs(projected.x) > OFFSCREEN_MARGIN || Math.abs(projected.y) > OFFSCREEN_MARGIN) return hidden

  return {
    x: (projected.x * 0.5 + 0.5) * window.innerWidth,
    y: (-projected.y * 0.5 + 0.5) * window.innerHeight,
    isVisible: true,
  }
}

export function screenTransform(point: ScreenPoint) {
  return `translate(${point.x}px, ${point.y}px) translate(-50%, -100%)`
}
