import type { Vector3 } from 'three'
import { createSeededRandom, randomUnitDirection, type SeededRandom } from '../../world/seededRandom'
import { SEA_RADIUS, unitsToDirection } from '../projection'
import type { Cottage } from './cottages'
import { FIELD_SIZE, type Field } from './countrysideFields'
import { landingPaths, pathNormal, type CountrysidePath } from './countrysidePaths'
import { directionAtOffset, tangentFrameAt, yawToward } from './tangentFrame'
import { terrainSampleAt } from './terrain'

interface Occupied {
  direction: Vector3
  radius: number
}

const LAYOUT_SEED = 5303
const SPOT_ATTEMPTS = 3000
const NEAR_TOWN_CLEARANCE_LIMIT = 30
const PATH_KEEP_CLEAR = 1.6
const COTTAGE_KEEP_CLEAR = 4.5
const COTTAGE_CLEARANCE = 6
const COTTAGE_PATH_OFFSET = 3
const FIELD_KEEP_CLEAR = 6.5
const FIELD_CLEARANCE = 8
const FOREST_CLEARANCE = 7
const FOREST_KEEP_CLEAR = 5
const FOREST_RADIUS = 4.4
const TREE_CLEARANCE = 3
const TREE_KEEP_CLEAR = 0.8
const TREES_PER_FOREST = { minimum: 18, maximum: 28 }
const LONE_TREES_PER_COTTAGE = 3
const LONE_TREE_RING = { inner: 4, outer: 6 }
const COUNTS = { nearCottages: 3, farCottages: 2, nearFields: 3, farFields: 3, nearForests: 8, farForests: 8 }

function distanceUnits(first: Vector3, second: Vector3) {
  return first.angleTo(second) * SEA_RADIUS
}

function isFree(direction: Vector3, radius: number, occupied: Occupied[]) {
  return occupied.every((other) => distanceUnits(direction, other.direction) >= other.radius + radius)
}

function isOpenMeadow(direction: Vector3, minimumClearance: number, maximumClearance = Infinity) {
  const sample = terrainSampleAt(direction)
  return sample.surface === 'meadow' && sample.clearance >= minimumClearance && sample.clearance <= maximumClearance
}

function findSpot(random: SeededRandom, accepts: (direction: Vector3) => boolean) {
  for (let attempt = 0; attempt < SPOT_ATTEMPTS; attempt++) {
    const direction = randomUnitDirection(random)
    if (accepts(direction)) return direction
  }
  return null
}

function cottageBesidePath(path: CountrysidePath, random: SeededRandom): Cottage {
  const lastIndex = path.points.length - 1
  const [east, north] = path.points[lastIndex]
  const [normalEast, normalNorth] = pathNormal(path, lastIndex)
  const side = random.next() < 0.5 ? -1 : 1
  const direction = unitsToDirection(east + normalEast * side * COTTAGE_PATH_OFFSET, north + normalNorth * side * COTTAGE_PATH_OFFSET)
  return { direction, yaw: yawToward(direction, path.directions[lastIndex]) }
}

function randomCottages(random: SeededRandom, occupied: Occupied[], count: number, maximumClearance: number) {
  const cottages: Cottage[] = []
  for (let index = 0; index < count; index++) {
    const direction = findSpot(random, (candidate) => isOpenMeadow(candidate, COTTAGE_CLEARANCE, maximumClearance) && isFree(candidate, COTTAGE_KEEP_CLEAR, occupied))
    if (!direction) continue
    occupied.push({ direction, radius: COTTAGE_KEEP_CLEAR })
    cottages.push({ direction, yaw: random.range(0, Math.PI * 2) })
  }
  return cottages
}

function isFieldSite(direction: Vector3, yaw: number, occupied: Occupied[]) {
  if (!isOpenMeadow(direction, FIELD_CLEARANCE) || !isFree(direction, FIELD_KEEP_CLEAR, occupied)) return false
  const frame = tangentFrameAt(direction, yaw)
  const halfWidth = FIELD_SIZE.width / 2
  const halfLength = FIELD_SIZE.length / 2
  return [-1, 1].every((sideEast) => [-1, 1].every((sideNorth) => isOpenMeadow(directionAtOffset(frame, sideEast * halfWidth, sideNorth * halfLength), TREE_CLEARANCE)))
}

function randomFields(random: SeededRandom, occupied: Occupied[], count: number, maximumClearance: number) {
  const fields: Field[] = []
  for (let index = 0; index < count; index++) {
    const yaw = random.range(0, Math.PI * 2)
    const direction = findSpot(random, (candidate) => isFieldSite(candidate, yaw, occupied) && isOpenMeadow(candidate, FIELD_CLEARANCE, maximumClearance))
    if (!direction) continue
    occupied.push({ direction, radius: FIELD_KEEP_CLEAR })
    fields.push({ direction, yaw })
  }
  return fields
}

function treesAround(center: Vector3, random: SeededRandom, occupied: Occupied[]) {
  const frame = tangentFrameAt(center)
  const treeCount = random.integer(TREES_PER_FOREST.minimum, TREES_PER_FOREST.maximum)
  const trees: Vector3[] = []
  for (let index = 0; index < treeCount; index++) {
    const angle = random.range(0, Math.PI * 2)
    const distance = FOREST_RADIUS * Math.sqrt(random.next())
    const direction = directionAtOffset(frame, Math.cos(angle) * distance, Math.sin(angle) * distance)
    if (!isOpenMeadow(direction, TREE_CLEARANCE) || !isFree(direction, TREE_KEEP_CLEAR, occupied)) continue
    occupied.push({ direction, radius: TREE_KEEP_CLEAR })
    trees.push(direction)
  }
  return trees
}

function randomForests(random: SeededRandom, occupied: Occupied[], count: number, maximumClearance: number) {
  const trees: Vector3[] = []
  for (let index = 0; index < count; index++) {
    const center = findSpot(random, (candidate) => isOpenMeadow(candidate, FOREST_CLEARANCE, maximumClearance) && isFree(candidate, FOREST_KEEP_CLEAR, occupied))
    if (!center) continue
    trees.push(...treesAround(center, random, occupied))
  }
  return trees
}

function loneTreesAround(cottage: Cottage, random: SeededRandom, occupied: Occupied[]) {
  const frame = tangentFrameAt(cottage.direction)
  const trees: Vector3[] = []
  for (let index = 0; index < LONE_TREES_PER_COTTAGE; index++) {
    const angle = random.range(0, Math.PI * 2)
    const distance = random.range(LONE_TREE_RING.inner, LONE_TREE_RING.outer)
    const direction = directionAtOffset(frame, Math.cos(angle) * distance, Math.sin(angle) * distance)
    if (!isOpenMeadow(direction, TREE_CLEARANCE) || !isFree(direction, TREE_KEEP_CLEAR, occupied)) continue
    occupied.push({ direction, radius: TREE_KEEP_CLEAR })
    trees.push(direction)
  }
  return trees
}

export function countrysideLayout() {
  const random = createSeededRandom(LAYOUT_SEED)
  const paths = landingPaths()
  const occupied: Occupied[] = paths.flatMap((path) => path.directions.map((direction) => ({ direction, radius: PATH_KEEP_CLEAR })))

  const pathCottages = paths.map((path) => cottageBesidePath(path, random))
  occupied.push(...pathCottages.map((cottage) => ({ direction: cottage.direction, radius: COTTAGE_KEEP_CLEAR })))
  const cottages = [
    ...pathCottages,
    ...randomCottages(random, occupied, COUNTS.nearCottages, NEAR_TOWN_CLEARANCE_LIMIT),
    ...randomCottages(random, occupied, COUNTS.farCottages, Infinity),
  ]
  const fields = [
    ...randomFields(random, occupied, COUNTS.nearFields, NEAR_TOWN_CLEARANCE_LIMIT),
    ...randomFields(random, occupied, COUNTS.farFields, Infinity),
  ]
  const forestTrees = [
    ...randomForests(random, occupied, COUNTS.nearForests, NEAR_TOWN_CLEARANCE_LIMIT),
    ...randomForests(random, occupied, COUNTS.farForests, Infinity),
  ]
  const loneTrees = cottages.flatMap((cottage) => loneTreesAround(cottage, random, occupied))
  return { paths, cottages, fields, treeDirections: [...forestTrees, ...loneTrees] }
}
