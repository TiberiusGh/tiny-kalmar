import { Vector3 } from 'three'

export interface WalkLoop {
  waypoints: Vector3[]
  segmentAngles: number[]
  totalAngle: number
}

const WAYPOINT_COUNT = 16

function perpendicularTo(direction: Vector3) {
  const helper = Math.abs(direction.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)
  return new Vector3().crossVectors(helper, direction).normalize()
}

export function directionOffsetFrom(center: Vector3, bearingRadians: number, angleRadians: number) {
  const firstTangent = perpendicularTo(center)
  const secondTangent = new Vector3().crossVectors(center, firstTangent)
  const tangent = firstTangent.multiplyScalar(Math.cos(bearingRadians)).addScaledVector(secondTangent, Math.sin(bearingRadians))
  return center.clone().multiplyScalar(Math.cos(angleRadians)).addScaledVector(tangent, Math.sin(angleRadians)).normalize()
}

function slerpDirection(from: Vector3, to: Vector3, blend: number) {
  const angle = from.angleTo(to)
  if (angle < 1e-6) return from.clone()
  const fromWeight = Math.sin((1 - blend) * angle) / Math.sin(angle)
  const toWeight = Math.sin(blend * angle) / Math.sin(angle)
  return from.clone().multiplyScalar(fromWeight).addScaledVector(to, toWeight).normalize()
}

function ovalRadiusAt(bearing: number, oval: OvalRadians) {
  const along = Math.cos(bearing - oval.turn)
  const across = Math.sin(bearing - oval.turn)
  return (oval.halfLong * oval.halfShort) / Math.hypot(oval.halfShort * along, oval.halfLong * across)
}

export interface OvalRadians {
  halfLong: number
  halfShort: number
  turn: number
}

export function walkLoopAround(center: Vector3, radiusRadians: number): WalkLoop {
  return walkOvalAround(center, { halfLong: radiusRadians, halfShort: radiusRadians, turn: 0 })
}

export function walkOvalAround(center: Vector3, oval: OvalRadians): WalkLoop {
  const waypoints = Array.from({ length: WAYPOINT_COUNT }, (_, index) => {
    const bearing = (index / WAYPOINT_COUNT) * Math.PI * 2
    return directionOffsetFrom(center, bearing, ovalRadiusAt(bearing, oval))
  })
  const segmentAngles = waypoints.map((waypoint, index) => waypoint.angleTo(waypoints[(index + 1) % WAYPOINT_COUNT]))
  const totalAngle = segmentAngles.reduce((sum, angle) => sum + angle, 0)
  return { waypoints, segmentAngles, totalAngle }
}

export function directionAlongLoop(loop: WalkLoop, angleAlong: number) {
  let remaining = ((angleAlong % loop.totalAngle) + loop.totalAngle) % loop.totalAngle
  for (let index = 0; index < loop.segmentAngles.length; index++) {
    if (remaining <= loop.segmentAngles[index]) {
      const nextWaypoint = loop.waypoints[(index + 1) % loop.waypoints.length]
      return slerpDirection(loop.waypoints[index], nextWaypoint, remaining / loop.segmentAngles[index])
    }
    remaining -= loop.segmentAngles[index]
  }
  return loop.waypoints[0].clone()
}
