import { Vector3 } from 'three'
import type { LocalPoint } from './worldData'

export const METRES_PER_UNIT = 7
export const HEIGHT_EXAGGERATION = 1.7
export const METRES_PER_LEVEL = 3
export const SEA_RADIUS = 90
export const LAND_TOP_RADIUS = SEA_RADIUS + 0.6
export const SEA_FLOOR_RADIUS = SEA_RADIUS - 0.3

const PROJECTION_CENTRE: LocalPoint = [50, 60]

export function localToUnits(point: LocalPoint): [number, number] {
  return [(point[0] - PROJECTION_CENTRE[0]) / METRES_PER_UNIT, (point[1] - PROJECTION_CENTRE[1]) / METRES_PER_UNIT]
}

export function unitsToLocal(east: number, north: number): LocalPoint {
  return [east * METRES_PER_UNIT + PROJECTION_CENTRE[0], north * METRES_PER_UNIT + PROJECTION_CENTRE[1]]
}

export function unitsToDirection(east: number, north: number) {
  const distance = Math.hypot(east, north)
  if (distance < 1e-9) return new Vector3(0, 1, 0)
  const polarAngle = distance / SEA_RADIUS
  const horizontal = Math.sin(polarAngle) / distance
  return new Vector3(east * horizontal, Math.cos(polarAngle), -north * horizontal)
}

export function localToDirection(point: LocalPoint) {
  const [east, north] = localToUnits(point)
  return unitsToDirection(east, north)
}

export function directionToUnits(direction: Vector3): [number, number] {
  const unitDirection = direction.clone().normalize()
  const polarAngle = Math.acos(Math.min(1, Math.max(-1, unitDirection.y)))
  const horizontalLength = Math.hypot(unitDirection.x, unitDirection.z)
  if (horizontalLength < 1e-9) return [0, 0]
  const distance = polarAngle * SEA_RADIUS
  return [(unitDirection.x / horizontalLength) * distance, (-unitDirection.z / horizontalLength) * distance]
}

export function directionToLocal(direction: Vector3): LocalPoint {
  const [east, north] = directionToUnits(direction)
  return unitsToLocal(east, north)
}

export function levelsToHeight(levels: number) {
  return (levels * METRES_PER_LEVEL * HEIGHT_EXAGGERATION) / METRES_PER_UNIT
}
