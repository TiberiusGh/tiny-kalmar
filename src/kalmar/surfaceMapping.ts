import { Vector3 } from 'three'
import { SEA_RADIUS, unitsToDirection } from './projection'
import type { UnitPoint } from './sphericalGeometry'

export interface SurfaceMapping {
  directionAt(point: UnitPoint): Vector3
}

export interface TangentAxes {
  up: Vector3
  east: Vector3
  north: Vector3
}

export const projectionMapping: SurfaceMapping = {
  directionAt: ([east, north]) => unitsToDirection(east, north),
}

export function tangentFrameMapping(axes: TangentAxes): SurfaceMapping {
  return {
    directionAt([east, north]) {
      const distance = Math.hypot(east, north)
      if (distance < 1e-9) return axes.up.clone()
      const polarAngle = distance / SEA_RADIUS
      const horizontal = Math.sin(polarAngle) / distance
      return axes.up
        .clone()
        .multiplyScalar(Math.cos(polarAngle))
        .addScaledVector(axes.east, east * horizontal)
        .addScaledVector(axes.north, north * horizontal)
    },
  }
}

let activeMapping = projectionMapping

export function surfaceDirection(point: UnitPoint) {
  return activeMapping.directionAt(point)
}

export function withSurfaceMapping<Result>(mapping: SurfaceMapping, build: () => Result) {
  const previousMapping = activeMapping
  activeMapping = mapping
  try {
    return build()
  } finally {
    activeMapping = previousMapping
  }
}
