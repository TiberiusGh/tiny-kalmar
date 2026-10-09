import type { Vector3 } from 'three'
import { createSeededRandom, type SeededRandom } from '../../world/seededRandom'
import { METRES_PER_UNIT, directionToLocal, localToDirection } from '../projection'
import { clearanceFromRealKalmar } from '../ground/terrain'
import { createSegmentIndex } from '../ground/segmentIndex'
import { tangentFrameMapping } from '../surfaceMapping'
import { kalmarWorld, type LocalPoint } from '../worldData'
import { STREET_WIDTH, allCityCells, isCubeCornerCell, type CityCell } from './cubeSphereGrid'

export type BlockKind = 'houses' | 'park' | 'square' | 'church' | 'waterTower' | 'windmill'
export type HouseDistrict = 'pastel' | 'falu'

export interface CityBlock {
  cell: CityCell
  kind: BlockKind
  district: HouseDistrict
  halfEast: number
  halfNorth: number
}

const CITY_SEED = 1620
const REAL_KALMAR_MARGIN_UNITS = 1.5
const REAL_CONTENT_CLEARANCE_UNITS = 2.5
const SAMPLES_PER_AXIS = 5
const LANDMARK_MINIMUM_HALF_SIZE = 2.1
const PARK_SHARE = 0.15
const SQUARE_SHARE = 0.05
const FALU_DISTRICT_COUNT = 2
const FALU_DISTRICT_RADIANS = 0.45
const LANDMARK_KINDS: BlockKind[] = ['church', 'windmill', 'waterTower', 'church', 'windmill', 'waterTower']

function edgesOf(points: LocalPoint[]) {
  return points.slice(0, -1).map((start, index) => ({ start, end: points[index + 1] }))
}

const realContentIndex = createSegmentIndex(
  [...kalmarWorld.roads.flatMap((road) => edgesOf(road.points)), ...kalmarWorld.buildings.flatMap((building) => edgesOf(building.polygon[0]))],
  80,
)

function blockHalfSizes(cell: CityCell) {
  return { halfEast: (cell.eastSize - STREET_WIDTH) / 2, halfNorth: (cell.northSize - STREET_WIDTH) / 2 }
}

function blockSamplePoints(cell: CityCell): LocalPoint[] {
  const { halfEast, halfNorth } = blockHalfSizes(cell)
  const mapping = tangentFrameMapping(cell.axes)
  const fractions = Array.from({ length: SAMPLES_PER_AXIS }, (_, step) => (step / (SAMPLES_PER_AXIS - 1)) * 2 - 1)
  return fractions.flatMap((eastFraction) =>
    fractions.map((northFraction) => directionToLocal(mapping.directionAt([eastFraction * halfEast, northFraction * halfNorth]))),
  )
}

function isClearOfRealKalmar(points: LocalPoint[]) {
  return points.every((point) => clearanceFromRealKalmar(point, REAL_KALMAR_MARGIN_UNITS + 1) >= REAL_KALMAR_MARGIN_UNITS)
}

function isClearOfRealContent(points: LocalPoint[]) {
  const reachMetres = REAL_CONTENT_CLEARANCE_UNITS * METRES_PER_UNIT
  return points.every((point) => realContentIndex.nearestDistance(point, reachMetres) === Infinity)
}

function canHoldBlock(cell: CityCell) {
  if (isCubeCornerCell(cell)) return false
  const points = blockSamplePoints(cell)
  return isClearOfRealKalmar(points) && isClearOfRealContent(points)
}

function hasRoomForLandmark(cell: CityCell) {
  const { halfEast, halfNorth } = blockHalfSizes(cell)
  return Math.min(halfEast, halfNorth) >= LANDMARK_MINIMUM_HALF_SIZE
}

function farthestFrom(candidates: CityCell[], chosen: Vector3[]) {
  const distanceToChosen = (cell: CityCell) => Math.min(...chosen.map((direction) => cell.centre.angleTo(direction)))
  return candidates.reduce((best, cell) => (distanceToChosen(cell) > distanceToChosen(best) ? cell : best))
}

function spreadOutCells(candidates: CityCell[], count: number, firstDirection: Vector3) {
  const chosen: CityCell[] = [candidates.reduce((best, cell) => (cell.centre.angleTo(firstDirection) < best.centre.angleTo(firstDirection) ? cell : best))]
  while (chosen.length < count) chosen.push(farthestFrom(candidates, chosen.map((cell) => cell.centre)))
  return chosen
}

function faluDistrictCentres(candidates: CityCell[], random: SeededRandom) {
  const first = random.pick(candidates)
  const centres = [first.centre]
  while (centres.length < FALU_DISTRICT_COUNT) centres.push(farthestFrom(candidates, centres).centre)
  return centres
}

function districtOf(cell: CityCell, faluCentres: Vector3[]): HouseDistrict {
  const isFalu = faluCentres.some((centre) => cell.centre.angleTo(centre) < FALU_DISTRICT_RADIANS)
  return isFalu ? 'falu' : 'pastel'
}

function kindOf(roll: number): BlockKind {
  if (roll < SQUARE_SHARE) return 'square'
  if (roll < SQUARE_SHARE + PARK_SHARE) return 'park'
  return 'houses'
}

function createCityBlocks() {
  const candidates = allCityCells().filter(canHoldBlock)
  const random = createSeededRandom(CITY_SEED)
  const roomyCandidates = candidates.filter((cell) => hasRoomForLandmark(cell))
  const landmarkCells = spreadOutCells(roomyCandidates, LANDMARK_KINDS.length, localToDirection(kalmarWorld.spawn).negate())
  const faluCentres = faluDistrictCentres(candidates, random)
  return candidates.map((cell): CityBlock => {
    const landmarkIndex = landmarkCells.indexOf(cell)
    const kind = landmarkIndex >= 0 ? LANDMARK_KINDS[landmarkIndex] : kindOf(random.next())
    return { cell, kind, district: districtOf(cell, faluCentres), ...blockHalfSizes(cell) }
  })
}

export const cityBlocks = createCityBlocks()
