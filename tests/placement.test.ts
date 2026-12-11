import type { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { pointFromFrame, type OrientedFrame } from '../src/kalmar/buildings/orientedFrame'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import type { UnitPoint } from '../src/kalmar/sphericalGeometry'
import { placementMapping, surfaceDistance } from '../src/kalmar/world/globe'
import { distanceOutsidePaths } from '../src/kalmar/world/pathRoutes'
import type { LaneRecord } from '../src/kalmar/world/laneRecords'
import type { SolidFootprint } from '../src/kalmar/world/solidFootprints'
import { terrainSampleAt } from '../src/kalmar/world/terrain'
import { shoreAt } from '../src/kalmar/world/water'
import { failureReport, pocketsUnderTest, type BuiltPocket } from './support/worldFixture'

const MAXIMUM_TOUCH = 0.06
const GROUND_TOLERANCE = 0.08
const BUILDING_WALL_MARGIN = 0.2
const FLOATING_KINDS = ['boat']
const LANE_ALLOWED_KINDS = ['car', 'bus', 'ambulance', 'bike', 'building']
const LANE_EDGE_MARGIN = 0.05
const SELF_FOOTPRINTED_KINDS = ['building', 'stall', 'kiosk']

function dot(first: UnitPoint, second: UnitPoint) {
  return first[0] * second[0] + first[1] * second[1]
}

function projectedHalfExtent(frame: OrientedFrame, axis: UnitPoint) {
  return frame.halfLength * Math.abs(dot(frame.alongAxis, axis)) + frame.halfWidth * Math.abs(dot(frame.acrossAxis, axis))
}

function overlapDepth(first: OrientedFrame, second: OrientedFrame) {
  const centreOffset: UnitPoint = [second.centre[0] - first.centre[0], second.centre[1] - first.centre[1]]
  const axes = [first.alongAxis, first.acrossAxis, second.alongAxis, second.acrossAxis]
  return Math.min(...axes.map((axis) => projectedHalfExtent(first, axis) + projectedHalfExtent(second, axis) - Math.abs(dot(centreOffset, axis))))
}

function describeSolid(built: BuiltPocket, solid: SolidFootprint) {
  return `${built.id} ${solid.kind}@${JSON.stringify(solid.frame.centre.map((value) => Number(value.toFixed(1))))}`
}

function footprintPoints(frame: OrientedFrame): UnitPoint[] {
  const corners = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ].map(([along, across]) => pointFromFrame(frame, along * frame.halfLength, across * frame.halfWidth))
  return [frame.centre, ...corners]
}

function groundDirections(built: BuiltPocket, solid: SolidFootprint) {
  const mapping = placementMapping(built.pocket)
  return footprintPoints(solid.frame).map((point) => mapping.directionAt(point))
}

function groundProblem(direction: Vector3) {
  if (shoreAt(direction)?.isWater) return 'stands in water'
  const groundOffset = terrainSampleAt(direction).radius - LAND_TOP_RADIUS
  if (groundOffset < -GROUND_TOLERANCE) return `floats ${(-groundOffset).toFixed(2)} above the ground`
  if (groundOffset > GROUND_TOLERANCE) return `is buried ${groundOffset.toFixed(2)} in a hill`
  return null
}

function isOnWater(direction: Vector3) {
  return shoreAt(direction)?.isWater === true || terrainSampleAt(direction).surface === 'seabed'
}

function landedSolids(built: BuiltPocket) {
  return built.parts.solids.filter((solid) => !FLOATING_KINDS.includes(solid.kind))
}

function overlapFailures(built: BuiltPocket) {
  const solids = built.parts.solids
  return solids.flatMap((first, index) =>
    solids.slice(index + 1).flatMap((second) => {
      const depth = overlapDepth(first.frame, second.frame)
      return depth > MAXIMUM_TOUCH
        ? [`${describeSolid(built, first)} overlaps ${second.kind}@${JSON.stringify(second.frame.centre)} by ${depth.toFixed(2)}`]
        : []
    }),
  )
}

function groundFailures(built: BuiltPocket) {
  return landedSolids(built).flatMap((solid) => {
    const problem = groundDirections(built, solid)
      .map(groundProblem)
      .find((found) => found !== null)
    return problem ? [`${describeSolid(built, solid)} ${problem}`] : []
  })
}

function boatFailures(built: BuiltPocket) {
  return built.parts.solids
    .filter((solid) => FLOATING_KINDS.includes(solid.kind))
    .filter((solid) => !groundDirections(built, solid).every(isOnWater))
    .map((solid) => `${describeSolid(built, solid)} is not fully on water`)
}

function pathFailures(built: BuiltPocket) {
  return landedSolids(built)
    .filter((solid) => groundDirections(built, solid).some((direction) => distanceOutsidePaths(direction) < 0))
    .map((solid) => `${describeSolid(built, solid)} stands on a walking path`)
}

function distanceToSegment(point: UnitPoint, start: UnitPoint, end: UnitPoint) {
  const segment: UnitPoint = [end[0] - start[0], end[1] - start[1]]
  const lengthSquared = dot(segment, segment)
  const fraction = lengthSquared === 0 ? 0 : Math.min(1, Math.max(0, dot([point[0] - start[0], point[1] - start[1]], segment) / lengthSquared))
  return Math.hypot(point[0] - (start[0] + segment[0] * fraction), point[1] - (start[1] + segment[1] * fraction))
}

function isOnLane(lane: LaneRecord, point: UnitPoint) {
  const segmentDistances = lane.points.slice(1).map((end, index) => distanceToSegment(point, lane.points[index], end))
  const nearest = Math.min(...segmentDistances, ...lane.points.map((corner) => Math.hypot(point[0] - corner[0], point[1] - corner[1])))
  return nearest < lane.halfWidth - LANE_EDGE_MARGIN
}

function laneFailures(built: BuiltPocket) {
  return landedSolids(built)
    .filter((solid) => !LANE_ALLOWED_KINDS.includes(solid.kind))
    .filter((solid) => built.parts.lanes.some((lane) => isOnLane(lane, solid.frame.centre)))
    .map((solid) => `${describeSolid(built, solid)} stands on a lane`)
}

function isInsideBuilding(built: BuiltPocket, direction: Vector3) {
  return built.parts.footprints.some(
    (footprint) => surfaceDistance(direction, footprint.position.clone().normalize()) < footprint.radius - BUILDING_WALL_MARGIN,
  )
}

function buildingFailures(built: BuiltPocket) {
  const mapping = placementMapping(built.pocket)
  return landedSolids(built)
    .filter((solid) => !SELF_FOOTPRINTED_KINDS.includes(solid.kind))
    .filter((solid) => isInsideBuilding(built, mapping.directionAt(solid.frame.centre)))
    .map((solid) => `${describeSolid(built, solid)} stands inside a building`)
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))('placement in %s', (_, built) => {
  test('separate objects do not overlap', () => {
    expect(failureReport('Overlapping objects', overlapFailures(built), 500)).toBe('')
  })

  test('objects stand on flat dry ground', () => {
    expect(failureReport('Badly grounded objects', groundFailures(built), 500)).toBe('')
  })

  test('boats float on water', () => {
    expect(failureReport('Stranded boats', boatFailures(built), 500)).toBe('')
  })

  test('objects stay off the walking paths', () => {
    expect(failureReport('Objects on paths', pathFailures(built), 500)).toBe('')
  })

  test('objects stay off the lanes and streets', () => {
    expect(failureReport('Objects on lanes', laneFailures(built), 500)).toBe('')
  })

  test('objects are not inside buildings', () => {
    expect(failureReport('Objects inside buildings', buildingFailures(built), 500)).toBe('')
  })
})
