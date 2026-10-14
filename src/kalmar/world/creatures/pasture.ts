import { pointInFrame, type OrientedFrame } from '../../buildings/orientedFrame'
import type { UnitPoint } from '../../sphericalGeometry'

export interface Pasture {
  centre: UnitPoint
  halfEast: number
  halfNorth: number
  depthInside(point: UnitPoint): number
}

export interface Obstacle {
  distanceFrom(point: UnitPoint): number
}

export function rectanglePasture(centre: UnitPoint, halfEast: number, halfNorth: number): Pasture {
  return {
    centre,
    halfEast,
    halfNorth,
    depthInside: (point) => Math.min(halfEast - Math.abs(point[0] - centre[0]), halfNorth - Math.abs(point[1] - centre[1])),
  }
}

export function circlePasture(centre: UnitPoint, radius: number): Pasture {
  return {
    centre,
    halfEast: radius,
    halfNorth: radius,
    depthInside: (point) => radius - Math.hypot(point[0] - centre[0], point[1] - centre[1]),
  }
}

export function circleObstacle(centre: UnitPoint, radius: number): Obstacle {
  return { distanceFrom: (point) => Math.max(0, Math.hypot(point[0] - centre[0], point[1] - centre[1]) - radius) }
}

export function frameObstacle(frame: OrientedFrame): Obstacle {
  return {
    distanceFrom(point) {
      const [along, across] = pointInFrame(frame, point)
      return Math.hypot(Math.max(0, Math.abs(along) - frame.halfLength), Math.max(0, Math.abs(across) - frame.halfWidth))
    },
  }
}
