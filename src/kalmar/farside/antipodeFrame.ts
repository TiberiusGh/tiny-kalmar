import { Vector3 } from 'three'
import { SEA_RADIUS } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import { tangentFrameMapping, type SurfaceMapping, type TangentAxes } from '../surfaceMapping'

export interface PlotPlacement {
  point: UnitPoint
  rotationDegrees: number
}

const ANTIPODE_AXES: TangentAxes = { up: new Vector3(0, -1, 0), east: new Vector3(1, 0, 0), north: new Vector3(0, 0, 1) }
const CHART_PROBE_UNITS = 0.01

export const antipodeMapping = tangentFrameMapping(ANTIPODE_AXES)

export function antipodeDirection(point: UnitPoint) {
  return antipodeMapping.directionAt(point)
}

export function directionToAntipodeUnits(direction: Vector3): UnitPoint {
  const polarAngle = Math.acos(Math.min(1, Math.max(-1, -direction.y / direction.length())))
  const horizontalLength = Math.hypot(direction.x, direction.z)
  if (horizontalLength < 1e-9) return [0, 0]
  const distance = polarAngle * SEA_RADIUS
  return [(direction.x / horizontalLength) * distance, (direction.z / horizontalLength) * distance]
}

function chartEastAt(point: UnitPoint, up: Vector3) {
  const ahead = antipodeDirection([point[0] + CHART_PROBE_UNITS, point[1]])
  const behind = antipodeDirection([point[0] - CHART_PROBE_UNITS, point[1]])
  const east = ahead.sub(behind)
  return east.addScaledVector(up, -east.dot(up)).normalize()
}

export function plotAxes(placement: PlotPlacement): TangentAxes {
  const up = antipodeDirection(placement.point)
  const chartEast = chartEastAt(placement.point, up)
  const chartNorth = new Vector3().crossVectors(up, chartEast)
  const rotation = (placement.rotationDegrees * Math.PI) / 180
  const east = chartEast.clone().multiplyScalar(Math.cos(rotation)).addScaledVector(chartNorth, Math.sin(rotation))
  const north = new Vector3().crossVectors(up, east)
  return { up, east, north }
}

export function plotMapping(placement: PlotPlacement): SurfaceMapping {
  return tangentFrameMapping(plotAxes(placement))
}
