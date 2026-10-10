import type { Footprint } from '../../world/props'
import type { UnitPoint } from '../sphericalGeometry'
import { wellCentre } from './castleCourtyard'
import { GATE_HALF_WIDTH } from './castleRampart'
import { TOWER_RADIUS, type CastleLayout } from './castleLayout'
import { pointFromFrame, ringCentroid, type OrientedFrame } from './orientedFrame'
import { surfacePoint } from './primitives'

interface Circle {
  centre: UnitPoint
  radius: number
}

const SAMPLE_SPACING = 0.9
const MINIMUM_RADIUS = 0.3
const SMALL_BUILDING_EXTENT = 2.2
const WING_CIRCLE_SPACING = 1
const WELL_RADIUS = 0.7

function toFootprint(circle: Circle): Footprint {
  return { position: surfacePoint(circle.centre, 0), radius: circle.radius }
}

function distanceBetween(first: UnitPoint, second: UnitPoint) {
  return Math.hypot(first[0] - second[0], first[1] - second[1])
}

function isInsideRing(point: UnitPoint, ring: UnitPoint[]) {
  let inside = false
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const [currentEast, currentNorth] = ring[index]
    const [previousEast, previousNorth] = ring[previous]
    if (currentNorth > point[1] === previousNorth > point[1]) continue
    const crossingEast = ((previousEast - currentEast) * (point[1] - currentNorth)) / (previousNorth - currentNorth) + currentEast
    if (point[0] < crossingEast) inside = !inside
  }
  return inside
}

function distanceToSegment(point: UnitPoint, start: UnitPoint, end: UnitPoint) {
  const deltaEast = end[0] - start[0]
  const deltaNorth = end[1] - start[1]
  const lengthSquared = deltaEast * deltaEast + deltaNorth * deltaNorth || 1
  const fraction = Math.min(1, Math.max(0, ((point[0] - start[0]) * deltaEast + (point[1] - start[1]) * deltaNorth) / lengthSquared))
  return distanceBetween(point, [start[0] + deltaEast * fraction, start[1] + deltaNorth * fraction])
}

function distanceToRing(point: UnitPoint, ring: UnitPoint[]) {
  return Math.min(...ring.map((start, index) => distanceToSegment(point, start, ring[(index + 1) % ring.length])))
}

function wholeBuildingCircle(outline: UnitPoint[]): Circle {
  const centre = ringCentroid(outline)
  return { centre, radius: Math.max(...outline.map((corner) => distanceBetween(corner, centre))) }
}

function isSmall(outline: UnitPoint[]) {
  const easts = outline.map((corner) => corner[0])
  const norths = outline.map((corner) => corner[1])
  return Math.max(...easts) - Math.min(...easts) < SMALL_BUILDING_EXTENT && Math.max(...norths) - Math.min(...norths) < SMALL_BUILDING_EXTENT
}

function interiorCircles(outline: UnitPoint[]): Circle[] {
  const easts = outline.map((corner) => corner[0])
  const norths = outline.map((corner) => corner[1])
  const circles: Circle[] = []
  for (let east = Math.min(...easts) + SAMPLE_SPACING / 2; east < Math.max(...easts); east += SAMPLE_SPACING) {
    for (let north = Math.min(...norths) + SAMPLE_SPACING / 2; north < Math.max(...norths); north += SAMPLE_SPACING) {
      const centre: UnitPoint = [east, north]
      if (!isInsideRing(centre, outline)) continue
      circles.push({ centre, radius: Math.min(SAMPLE_SPACING, Math.max(MINIMUM_RADIUS, distanceToRing(centre, outline))) })
    }
  }
  return circles
}

export function buildingFootprints(outline: UnitPoint[]): Footprint[] {
  if (isSmall(outline)) return [toFootprint(wholeBuildingCircle(outline))]
  const circles = interiorCircles(outline)
  if (circles.length === 0) return [toFootprint(wholeBuildingCircle(outline))]
  return circles.map(toFootprint)
}

function wingCircles(frame: OrientedFrame, hasGate: boolean): Circle[] {
  const stepCount = Math.round((frame.halfLength * 2) / WING_CIRCLE_SPACING)
  const alongPositions = Array.from({ length: stepCount + 1 }, (_, step) => -frame.halfLength + (step * frame.halfLength * 2) / stepCount)
  const clearOfGate = (along: number) => !hasGate || Math.abs(along) > GATE_HALF_WIDTH + frame.halfWidth * 1.5
  return alongPositions.filter(clearOfGate).map((along) => ({ centre: pointFromFrame(frame, along, 0), radius: frame.halfWidth }))
}

export function castleFootprints(layout: CastleLayout): Footprint[] {
  const wings = layout.rampartWings.flatMap((wing) => wingCircles(wing.frame, wing.hasGate))
  const towers = layout.towerCentres.map((centre): Circle => ({ centre, radius: TOWER_RADIUS }))
  const well: Circle = { centre: wellCentre(layout.courtyard), radius: WELL_RADIUS }
  return [...wings, ...towers, well].map(toFootprint)
}
