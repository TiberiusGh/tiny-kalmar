import { Vector3 } from 'three'
import { fractalNoise } from '../../planet/noise'
import { createSeededRandom } from '../../world/seededRandom'
import { treeGeometriesAtDirection } from '../ground/trees'
import { globeDirection, surfaceDistance } from './globe'
import { pockets, type Pocket } from './layout'
import { distanceOutsidePaths } from './pathRoutes'
import { shoreAt } from './water'
import { terrainRadiusAt } from './terrain'

const CANDIDATE_COUNT = 9000
const GROVE_FREQUENCY = 3.4
const GROVE_SEED = 77
const GROVE_THRESHOLD = 0.22
const POCKET_CLEARANCE = 1.5
const PATH_CLEARANCE = 1.4
const TREE_SPACING = 1.3
const SHORE_CLEARANCE = 2.2
const MAXIMUM_TREE_COUNT = 360
const LONELY_DISTANCE = 3.6
const TREE_SEED_OFFSET = 30000

const pocketCentres = Object.values<Pocket>(pockets).map((pocket) => ({ direction: globeDirection(pocket), flatRadius: pocket.kit.flatRadius }))

function randomDirection(random: ReturnType<typeof createSeededRandom>) {
  const height = random.range(-1, 1)
  const angle = random.range(0, Math.PI * 2)
  const ring = Math.sqrt(1 - height * height)
  return new Vector3(ring * Math.cos(angle), height, ring * Math.sin(angle))
}

function isInGrove(direction: Vector3) {
  return fractalNoise(direction.x * GROVE_FREQUENCY, direction.y * GROVE_FREQUENCY, direction.z * GROVE_FREQUENCY, GROVE_SEED, 2) > GROVE_THRESHOLD
}

function isClearMeadow(direction: Vector3) {
  if (pocketCentres.some((pocket) => surfaceDistance(direction, pocket.direction) < pocket.flatRadius + POCKET_CLEARANCE)) return false
  const shore = shoreAt(direction)
  if (shore && (shore.isWater || shore.shoreDistance < SHORE_CLEARANCE)) return false
  return distanceOutsidePaths(direction) > PATH_CLEARANCE
}

function distanceToNearestContent(direction: Vector3, chosen: Vector3[]) {
  const pocketDistance = Math.min(...pocketCentres.map((pocket) => surfaceDistance(direction, pocket.direction) - pocket.flatRadius))
  const treeDistance = Math.min(Infinity, ...chosen.map((other) => surfaceDistance(direction, other)))
  return Math.min(pocketDistance, treeDistance, distanceOutsidePaths(direction))
}

function isSpacedFrom(chosen: Vector3[], direction: Vector3) {
  return chosen.every((other) => surfaceDistance(direction, other) > TREE_SPACING)
}

export function meadowTreeGeometries() {
  const random = createSeededRandom(GROVE_SEED)
  const chosen: Vector3[] = []
  for (let candidate = 0; candidate < CANDIDATE_COUNT && chosen.length < MAXIMUM_TREE_COUNT; candidate++) {
    const direction = randomDirection(random)
    if (!isClearMeadow(direction) || !isSpacedFrom(chosen, direction)) continue
    if (!isInGrove(direction) && distanceToNearestContent(direction, chosen) < LONELY_DISTANCE) continue
    chosen.push(direction)
  }
  return chosen.map((direction, index) => treeGeometriesAtDirection(direction, TREE_SEED_OFFSET + index, terrainRadiusAt(direction) - 0.05))
}
