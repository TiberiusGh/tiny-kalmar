import { MathUtils, Vector3 } from 'three'
import { SEA_RADIUS } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import { tangentFrameMapping, type SurfaceMapping, type TangentAxes } from '../surfaceMapping'

export interface GlobePoint {
  latitude: number
  longitude: number
}

export interface GlobePlacement extends GlobePoint {
  rotationDegrees: number
}

export function globeDirection({ latitude, longitude }: GlobePoint) {
  const latitudeRadians = MathUtils.degToRad(latitude)
  const longitudeRadians = MathUtils.degToRad(longitude)
  return new Vector3(Math.cos(latitudeRadians) * Math.sin(longitudeRadians), Math.sin(latitudeRadians), Math.cos(latitudeRadians) * Math.cos(longitudeRadians))
}

function eastAlongLongitude(longitude: number) {
  const longitudeRadians = MathUtils.degToRad(longitude)
  return new Vector3(Math.cos(longitudeRadians), 0, -Math.sin(longitudeRadians))
}

export function placementAxes(placement: GlobePlacement): TangentAxes {
  const up = globeDirection(placement)
  const unrotatedEast = eastAlongLongitude(placement.longitude)
  const unrotatedNorth = new Vector3().crossVectors(up, unrotatedEast)
  const rotation = MathUtils.degToRad(placement.rotationDegrees)
  const east = unrotatedEast.multiplyScalar(Math.cos(rotation)).addScaledVector(unrotatedNorth, Math.sin(rotation))
  const north = new Vector3().crossVectors(up, east)
  return { up, east, north }
}

export function placementMapping(placement: GlobePlacement): SurfaceMapping {
  return tangentFrameMapping(placementAxes(placement))
}

export function unitsInFrame(axes: TangentAxes, direction: Vector3): UnitPoint {
  const unitDirection = direction.clone().normalize()
  const polarAngle = Math.acos(MathUtils.clamp(unitDirection.dot(axes.up), -1, 1))
  const eastComponent = unitDirection.dot(axes.east)
  const northComponent = unitDirection.dot(axes.north)
  const horizontalLength = Math.hypot(eastComponent, northComponent)
  if (horizontalLength < 1e-9) return [0, 0]
  const distance = polarAngle * SEA_RADIUS
  return [(eastComponent / horizontalLength) * distance, (northComponent / horizontalLength) * distance]
}

export function surfaceDistance(from: Vector3, to: Vector3) {
  return Math.acos(MathUtils.clamp(from.dot(to), -1, 1)) * SEA_RADIUS
}

export function rotationFacing(point: GlobePoint, target: Vector3) {
  const axes = placementAxes({ ...point, rotationDegrees: 0 })
  const towardTarget = target.clone().addScaledVector(axes.up, -target.dot(axes.up))
  return MathUtils.radToDeg(Math.atan2(towardTarget.dot(axes.north), towardTarget.dot(axes.east)))
}
