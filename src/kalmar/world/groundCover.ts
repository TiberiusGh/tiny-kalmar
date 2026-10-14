import type { Vector3 } from 'three'
import { pointInFrame } from '../buildings/orientedFrame'
import type { UnitPoint } from '../sphericalGeometry'
import { globeDirection, placementAxes, surfaceDistance, unitsInFrame } from './globe'
import type { LaneRecord } from './laneRecords'
import type { Pocket } from './layout'
import type { PavedArea } from './pavedAreas'
import { distanceOutsidePaths } from './pathRoutes'
import type { PocketParts } from './pocketKit'
import { shoreAt } from './water'

export interface PocketGround {
  pocket: Pocket
  parts: Pick<PocketParts, 'pavedAreas' | 'lanes' | 'footprints' | 'solids'>
}

const PAVEMENT_EDGE_MARGIN = 0.05
const POCKET_REACH_MARGIN = 2
const SOLID_KINDS_WITHOUT_GRASS = ['building', 'stall', 'kiosk', 'plaque', 'flowerBed', 'planter', 'busStop']

export function isOnPavedArea(point: UnitPoint, area: PavedArea) {
  if (area.shape === 'disc') return Math.hypot(point[0] - area.centre[0], point[1] - area.centre[1]) < area.radius - PAVEMENT_EDGE_MARGIN
  const [along, across] = pointInFrame(area.frame, point)
  return Math.abs(along) < area.frame.halfLength - PAVEMENT_EDGE_MARGIN && Math.abs(across) < area.frame.halfWidth - PAVEMENT_EDGE_MARGIN
}

function distanceToSegment(point: UnitPoint, start: UnitPoint, end: UnitPoint) {
  const segment = [end[0] - start[0], end[1] - start[1]]
  const lengthSquared = segment[0] ** 2 + segment[1] ** 2
  const fraction = lengthSquared === 0 ? 0 : Math.min(1, Math.max(0, ((point[0] - start[0]) * segment[0] + (point[1] - start[1]) * segment[1]) / lengthSquared))
  return Math.hypot(point[0] - start[0] - segment[0] * fraction, point[1] - start[1] - segment[1] * fraction)
}

export function isOnLane(point: UnitPoint, lane: LaneRecord) {
  const nearest = Math.min(...lane.points.slice(1).map((end, index) => distanceToSegment(point, lane.points[index], end)))
  return nearest < lane.halfWidth - PAVEMENT_EDGE_MARGIN
}

export function nearbyGrounds<Ground extends PocketGround>(direction: Vector3, grounds: Ground[]) {
  return grounds.filter((ground) => surfaceDistance(direction, globeDirection(ground.pocket)) <= ground.pocket.kit.flatRadius + POCKET_REACH_MARGIN)
}

export function groundPoint(ground: PocketGround, direction: Vector3): UnitPoint {
  return unitsInFrame(placementAxes(ground.pocket), direction)
}

export function isOnLaneOf(ground: PocketGround, direction: Vector3) {
  const point = groundPoint(ground, direction)
  return ground.parts.lanes.some((lane) => isOnLane(point, lane))
}

export function isPaved(ground: PocketGround, direction: Vector3) {
  const point = groundPoint(ground, direction)
  return ground.parts.pavedAreas.some((area) => isOnPavedArea(point, area)) || ground.parts.lanes.some((lane) => isOnLane(point, lane))
}

function isUnderBuildingOrProp(ground: PocketGround, direction: Vector3) {
  const point = groundPoint(ground, direction)
  const isInBuilding = ground.parts.footprints.some((footprint) => surfaceDistance(direction, footprint.position.clone().normalize()) < footprint.radius)
  const isUnderProp = ground.parts.solids.some((solid) => {
    if (!SOLID_KINDS_WITHOUT_GRASS.includes(solid.kind)) return false
    const [along, across] = pointInFrame(solid.frame, point)
    return Math.abs(along) < solid.frame.halfLength && Math.abs(across) < solid.frame.halfWidth
  })
  return isInBuilding || isUnderProp
}

export function whyNotGreenGround(direction: Vector3, grounds: PocketGround[]) {
  if (shoreAt(direction)?.isWater) return 'in water'
  if (distanceOutsidePaths(direction) < 0) return 'on a world path'
  const nearby = nearbyGrounds(direction, grounds)
  const paved = nearby.find((ground) => isPaved(ground, direction))
  if (paved) return 'on pavement or a lane'
  if (nearby.some((ground) => isUnderBuildingOrProp(ground, direction))) return 'inside a building or under a prop'
  return null
}

export function isGreenGround(direction: Vector3, grounds: PocketGround[]) {
  return whyNotGreenGround(direction, grounds) === null
}
