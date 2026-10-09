import { Matrix4, Vector3 } from 'three'
import type { Planet } from '../planet/planet'

export interface LandSurface {
  position: Vector3
  up: Vector3
  upwardness: number
}

const NORMAL_SAMPLE_ANGLE = 0.01
const SNOW_HEIGHT_ABOVE_RADIUS = 2.6

export function tangentPerpendicularTo(up: Vector3) {
  const reference = Math.abs(up.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)
  return new Vector3().crossVectors(reference, up).normalize()
}

function surfaceNormalAt(planet: Planet, unitDirection: Vector3) {
  const center = planet.surfacePosition(unitDirection)
  const tangent = tangentPerpendicularTo(unitDirection)
  const bitangent = new Vector3().crossVectors(unitDirection, tangent)
  const tangentPoint = planet.surfacePosition(unitDirection.clone().addScaledVector(tangent, NORMAL_SAMPLE_ANGLE))
  const bitangentPoint = planet.surfacePosition(unitDirection.clone().addScaledVector(bitangent, NORMAL_SAMPLE_ANGLE))
  return new Vector3().crossVectors(tangentPoint.sub(center), bitangentPoint.sub(center)).normalize()
}

export function landSurfaceAt(planet: Planet, direction: Vector3, minimumHeightAboveWater: number): LandSurface | null {
  const unitDirection = direction.clone().normalize()
  const terrainRadius = planet.terrainRadiusAt(unitDirection)
  if (terrainRadius < planet.waterRadius + minimumHeightAboveWater) return null
  if (terrainRadius > planet.radius + SNOW_HEIGHT_ABOVE_RADIUS) return null

  const position = unitDirection.clone().multiplyScalar(terrainRadius)
  const up = surfaceNormalAt(planet, unitDirection)
  return { position, up, upwardness: up.dot(unitDirection) }
}

export function surfaceFrame(position: Vector3, up: Vector3, forward: Vector3) {
  const right = new Vector3().crossVectors(up, forward).normalize()
  const correctedForward = new Vector3().crossVectors(right, up)
  return new Matrix4().makeBasis(right, up, correctedForward).setPosition(position)
}
