import { MathUtils, Vector3 } from 'three'
import { fractalNoise } from '../../planet/noise'
import { LAND_TOP_RADIUS, METRES_PER_UNIT, SEA_FLOOR_RADIUS, SEA_RADIUS, directionToLocal, localToDirection } from '../projection'
import { kalmarWorld, type LocalPoint, type LocalPolygon } from '../worldData'
import { createPolygonSet } from './localGeometry'
import { createSegmentIndex, ringEdges, segmentPieces, type Segment } from './segmentIndex'

type Region = 'water' | 'town' | 'countryside'

export type SurfaceKind = 'seabed' | 'beach' | 'hidden' | 'meadow'

export interface TerrainSample {
  radius: number
  meshRadius: number
  surface: SurfaceKind
  clearance: number
  townDistance: number
  shoreDistance: number
}

export const BEACH_WIDTH = 1.5
export const TOWN_BLEND_DISTANCE = 4
export const SAND_STRIP_WIDTH = 0.7
const QUAY_DROP_DISTANCE = 1.3
const HIDDEN_DEPTH = 0.04
const HILL_HEIGHT = 1.2
const FLAT_NEAR_TOWN_DISTANCE = 1.5
const HILLS_FULL_DISTANCE = 16
const HILL_SEED = 41
const HILL_FREQUENCY = 1.7
const EDGE_PIECE_METRES = 6
const SIDE_PROBE_METRES = 4
const INDEX_CELL_METRES = 80
const CAP_MARGIN_RADIANS = 0.6
const REGION_CELL_METRES = 24
const REGION_CELL_HALF_DIAGONAL_METRES = (REGION_CELL_METRES * Math.SQRT2) / 2
const REGION_KEY_STRIDE = 100003

const waterSet = createPolygonSet(kalmarWorld.water)
const townLandSet = createPolygonSet(kalmarWorld.land)
const harbourSet = createPolygonSet([kalmarWorld.harbour])

function unitsToMetres(units: number) {
  return units * METRES_PER_UNIT
}

function ringsOf(polygons: LocalPolygon[]) {
  return polygons.flatMap((polygon) => polygon.flatMap((ring) => ringEdges(ring)))
}

function sideProbes(segment: Segment): [LocalPoint, LocalPoint] {
  const middle: LocalPoint = [(segment.start[0] + segment.end[0]) / 2, (segment.start[1] + segment.end[1]) / 2]
  const length = Math.hypot(segment.end[0] - segment.start[0], segment.end[1] - segment.start[1]) || 1
  const normal: LocalPoint = [(-(segment.end[1] - segment.start[1]) / length) * SIDE_PROBE_METRES, ((segment.end[0] - segment.start[0]) / length) * SIDE_PROBE_METRES]
  return [
    [middle[0] + normal[0], middle[1] + normal[1]],
    [middle[0] - normal[0], middle[1] - normal[1]],
  ]
}

function landSideOf(segment: Segment): LocalPoint | null {
  const [left, right] = sideProbes(segment)
  const leftIsWater = waterSet.contains(left)
  if (leftIsWater === waterSet.contains(right)) return null
  return leftIsWater ? right : left
}

function waterEdges() {
  const beach: Segment[] = []
  const quay: Segment[] = []
  for (const edge of ringsOf(kalmarWorld.water)) {
    for (const piece of segmentPieces(edge, EDGE_PIECE_METRES)) {
      const landSide = landSideOf(piece)
      if (!landSide) continue
      if (townLandSet.contains(landSide)) quay.push(piece)
      else beach.push(piece)
    }
  }
  return { beach, quay }
}

const classifiedWaterEdges = waterEdges()
const beachIndex = createSegmentIndex(classifiedWaterEdges.beach, INDEX_CELL_METRES)
const quayIndex = createSegmentIndex(classifiedWaterEdges.quay, INDEX_CELL_METRES)
const townEdgeIndex = createSegmentIndex(ringsOf(kalmarWorld.land), INDEX_CELL_METRES)
const harbourEdgeIndex = createSegmentIndex(ringsOf([kalmarWorld.harbour]), INDEX_CELL_METRES)
const regionBoundaryIndex = createSegmentIndex([...ringsOf(kalmarWorld.water), ...ringsOf(kalmarWorld.land)], INDEX_CELL_METRES)
const cachedCellRegions = new Map<number, Region | 'mixed'>()

function exactRegionAt(point: LocalPoint): Region {
  if (waterSet.contains(point)) return 'water'
  if (townLandSet.contains(point)) return 'town'
  return 'countryside'
}

function regionAt(point: LocalPoint): Region {
  const cellEast = Math.floor(point[0] / REGION_CELL_METRES)
  const cellNorth = Math.floor(point[1] / REGION_CELL_METRES)
  const key = cellEast * REGION_KEY_STRIDE + cellNorth
  let cellRegion = cachedCellRegions.get(key)
  if (cellRegion === undefined) {
    const center: LocalPoint = [(cellEast + 0.5) * REGION_CELL_METRES, (cellNorth + 0.5) * REGION_CELL_METRES]
    const hasBoundaryInside = regionBoundaryIndex.nearestDistance(center, REGION_CELL_HALF_DIAGONAL_METRES) < Infinity
    cellRegion = hasBoundaryInside ? 'mixed' : exactRegionAt(center)
    cachedCellRegions.set(key, cellRegion)
  }
  return cellRegion === 'mixed' ? exactRegionAt(point) : cellRegion
}

function farthestAngleOfTown() {
  const points = [...kalmarWorld.harbour[0], ...kalmarWorld.land.flatMap((polygon) => polygon[0])]
  return points.reduce((farthest, point) => Math.max(farthest, Math.acos(localToDirection(point).y)), 0)
}

const townCapMinimumHeight = Math.cos(Math.min(Math.PI, farthestAngleOfTown() + HILLS_FULL_DISTANCE / SEA_RADIUS + CAP_MARGIN_RADIANS))

function distanceInUnits(index: ReturnType<typeof createSegmentIndex>, point: LocalPoint, maximumUnits: number) {
  return index.nearestDistance(point, unitsToMetres(maximumUnits)) / METRES_PER_UNIT
}

export function isWaterAt(point: LocalPoint) {
  return regionAt(point) === 'water'
}

export function isTownLandAt(point: LocalPoint) {
  return regionAt(point) === 'town'
}

function clearanceFromTown(point: LocalPoint) {
  if (harbourSet.contains(point)) return 0
  const harbourDistance = distanceInUnits(harbourEdgeIndex, point, HILLS_FULL_DISTANCE)
  const townDistance = distanceInUnits(townEdgeIndex, point, HILLS_FULL_DISTANCE)
  return Math.min(harbourDistance, townDistance)
}

function hillHeight(direction: Vector3, clearance: number) {
  const ramp = MathUtils.smoothstep(clearance, FLAT_NEAR_TOWN_DISTANCE, HILLS_FULL_DISTANCE)
  const rolling = MathUtils.clamp(0.5 + 1.1 * fractalNoise(direction.x * HILL_FREQUENCY, direction.y * HILL_FREQUENCY, direction.z * HILL_FREQUENCY, HILL_SEED, 3), 0, 1)
  return HILL_HEIGHT * ramp * rolling
}

function waterSample(point: LocalPoint): TerrainSample {
  const shoreDistance = distanceInUnits(beachIndex, point, BEACH_WIDTH)
  const sample = { clearance: 0, townDistance: Infinity, shoreDistance }
  if (shoreDistance >= BEACH_WIDTH) return { ...sample, radius: SEA_FLOOR_RADIUS, meshRadius: SEA_FLOOR_RADIUS, surface: 'seabed' }
  const radius = MathUtils.lerp(LAND_TOP_RADIUS, SEA_FLOOR_RADIUS, shoreDistance / BEACH_WIDTH)
  return { ...sample, radius, meshRadius: radius, surface: 'beach' }
}

function townSample(point: LocalPoint): TerrainSample {
  const sample = { radius: LAND_TOP_RADIUS, clearance: 0, townDistance: 0, shoreDistance: Infinity, surface: 'hidden' as const }
  const quayDistance = distanceInUnits(quayIndex, point, QUAY_DROP_DISTANCE)
  if (quayDistance < QUAY_DROP_DISTANCE) return { ...sample, meshRadius: SEA_FLOOR_RADIUS }
  return { ...sample, meshRadius: LAND_TOP_RADIUS - HIDDEN_DEPTH }
}

function countrysideSample(direction: Vector3, point: LocalPoint): TerrainSample {
  const clearance = clearanceFromTown(point)
  const radius = LAND_TOP_RADIUS + hillHeight(direction, clearance)
  return {
    radius,
    meshRadius: radius,
    surface: 'meadow',
    clearance,
    townDistance: distanceInUnits(townEdgeIndex, point, TOWN_BLEND_DISTANCE),
    shoreDistance: distanceInUnits(beachIndex, point, SAND_STRIP_WIDTH),
  }
}

function faraway(direction: Vector3): TerrainSample {
  const radius = LAND_TOP_RADIUS + hillHeight(direction, Infinity)
  return {
    radius,
    meshRadius: radius,
    surface: 'meadow',
    clearance: Infinity,
    townDistance: Infinity,
    shoreDistance: Infinity,
  }
}

export function terrainSampleAt(direction: Vector3): TerrainSample {
  const unitDirection = direction.clone().normalize()
  if (unitDirection.y < townCapMinimumHeight) return faraway(unitDirection)
  const point = directionToLocal(unitDirection)
  const region = regionAt(point)
  if (region === 'water') return waterSample(point)
  if (region === 'town') return townSample(point)
  return countrysideSample(unitDirection, point)
}

export function terrainRadiusAt(direction: Vector3) {
  return terrainSampleAt(direction).radius
}
