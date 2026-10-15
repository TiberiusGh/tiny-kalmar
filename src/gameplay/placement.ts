import type { Vector3 } from 'three'
import type { Planet } from '../planet/planet'
import type { Footprint } from '../world/props'
import { placeDirection } from '../kalmar/world/places'
import type { NpcDefinition, WalkOval } from './content'
import { directionOffsetFrom, walkLoopAround, walkOvalAround, type WalkLoop } from './walkLoop'

export interface Placement {
  direction: Vector3
  walkLoop: WalkLoop | undefined
}

const MIN_LAND_MARGIN = 0.15
const MIN_SPAWN_DISTANCE = 4
const FOOTPRINT_CLEARANCE = 1
const WALKING_FOOTPRINT_CLEARANCE = 0.35
const MIN_NPC_SPACING = 2.5
const SEARCH_ANGLE_STEP = 0.01
const SEARCH_RING_COUNT = 60
const WALK_SEARCH_RING_COUNT = 6
const SEARCH_BEARING_COUNT = 16

function searchCandidates(desired: Vector3, ringCount: number) {
  const candidates = [desired]
  for (let ring = 1; ring <= ringCount; ring++) {
    for (let bearingIndex = 0; bearingIndex < SEARCH_BEARING_COUNT; bearingIndex++) {
      const bearing = (bearingIndex / SEARCH_BEARING_COUNT) * Math.PI * 2
      candidates.push(directionOffsetFrom(desired, bearing, ring * SEARCH_ANGLE_STEP))
    }
  }
  return candidates
}

export function walksAround(definition: NpcDefinition) {
  return definition.walkLoopRadius !== undefined || definition.walkOval !== undefined
}

function ovalRadians(oval: WalkOval, planetRadius: number) {
  return { halfLong: oval.halfLong / planetRadius, halfShort: oval.halfShort / planetRadius, turn: (oval.turnDegrees * Math.PI) / 180 }
}

export function findPlacement(options: {
  definition: NpcDefinition
  planet: Planet
  footprints: Footprint[]
  claimedPositions: Vector3[]
}): Placement {
  const { definition, planet, footprints, claimedPositions } = options
  const spawnPosition = planet.surfacePosition(planet.spawnDirection)
  const desired = placeDirection(definition.location.place, definition.location.offset)

  function walkLoopFor(center: Vector3) {
    if (definition.walkOval) return walkOvalAround(center, ovalRadians(definition.walkOval, planet.radius))
    if (definition.walkLoopRadius === undefined) return undefined
    return walkLoopAround(center, definition.walkLoopRadius / planet.radius)
  }

  function isOpenSpot(direction: Vector3, footprintClearance = FOOTPRINT_CLEARANCE) {
    if (planet.terrainRadiusAt(direction) <= planet.waterRadius + MIN_LAND_MARGIN) return false
    const position = planet.surfacePosition(direction)
    if (position.distanceTo(spawnPosition) < MIN_SPAWN_DISTANCE) return false
    if (footprints.some((footprint) => position.distanceTo(footprint.position) <= footprint.radius + footprintClearance)) return false
    return claimedPositions.every((claimed) => position.distanceTo(claimed) >= MIN_NPC_SPACING)
  }

  function isOpenPlacement(center: Vector3) {
    const walkLoop = walkLoopFor(center)
    if (!walkLoop) return isOpenSpot(center)
    return walkLoop.waypoints.every((waypoint) => isOpenSpot(waypoint, WALKING_FOOTPRINT_CLEARANCE))
  }

  const walkingDirection = !walksAround(definition) ? undefined : searchCandidates(desired, WALK_SEARCH_RING_COUNT).find(isOpenPlacement)
  if (walkingDirection) {
    const walkLoop = walkLoopFor(walkingDirection)
    claimedPositions.push(planet.surfacePosition(walkLoop ? walkLoop.waypoints[0] : walkingDirection))
    return { direction: walkingDirection, walkLoop }
  }
  const standingDirection = searchCandidates(desired, SEARCH_RING_COUNT).find(isOpenSpot) ?? desired
  claimedPositions.push(planet.surfacePosition(standingDirection))
  return { direction: standingDirection, walkLoop: undefined }
}
