import { Vector3 } from 'three'
import { tangentPerpendicularTo } from '../../world/landSurface'
import { SEA_RADIUS } from '../projection'

export interface TangentFrame {
  up: Vector3
  east: Vector3
  north: Vector3
}

export function tangentFrameAt(direction: Vector3, yaw = 0): TangentFrame {
  const up = direction.clone().normalize()
  const baseEast = tangentPerpendicularTo(up)
  const baseNorth = new Vector3().crossVectors(up, baseEast)
  const east = baseEast.clone().multiplyScalar(Math.cos(yaw)).addScaledVector(baseNorth, Math.sin(yaw))
  const north = baseNorth.clone().multiplyScalar(Math.cos(yaw)).addScaledVector(baseEast, -Math.sin(yaw))
  return { up, east, north }
}

export function directionAtOffset(frame: TangentFrame, eastUnits: number, northUnits: number) {
  return frame.up
    .clone()
    .addScaledVector(frame.east, eastUnits / SEA_RADIUS)
    .addScaledVector(frame.north, northUnits / SEA_RADIUS)
    .normalize()
}

export function yawToward(from: Vector3, target: Vector3) {
  const baseFrame = tangentFrameAt(from)
  const offset = target.clone().sub(from)
  return Math.atan2(-offset.dot(baseFrame.east), offset.dot(baseFrame.north))
}
