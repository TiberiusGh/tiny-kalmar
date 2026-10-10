import { Vector3 } from 'three'
import { fractalNoise } from '../../planet/noise'
import { createSeededRandom } from '../../world/seededRandom'
import { treeGeometriesAtDirection } from '../ground/trees'
import { globeDirection, surfaceDistance } from './globe'
import { pockets, type Pocket } from './layout'
import { distanceOutsidePaths } from './pathRoutes'
import { shoreAt } from './water'
import { terrainRadiusAt } from './terrain'

const CANDIDATE_COUNT = 2600
const GROVE_FREQUENCY = 3.4
const GROVE_SEED = 77
const GROVE_THRESHOLD = 0.22
const POCKET_CLEARANCE = 1.5
const PATH_CLEARANCE = 1.4
const TREE_SPACING = 1.3
const MAXIMUM_TREE_COUNT = 170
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
  if (shoreAt(direction)) return false
  return distanceOutsidePaths(direction) > PATH_CLEARANCE
}

function isSpacedFrom(chosen: Vector3[], direction: Vector3) {
  return chosen.every((other) => surfaceDistance(direction, other) > TREE_SPACING)
}

export function meadowTreeGeometries() {
  const random = createSeededRandom(GROVE_SEED)
  const chosen: Vector3[] = []
  for (let candidate = 0; candidate < CANDIDATE_COUNT && chosen.length < MAXIMUM_TREE_COUNT; candidate++) {
    const direction = randomDirection(random)
    if (!isInGrove(direction) || !isClearMeadow(direction) || !isSpacedFrom(chosen, direction)) continue
    chosen.push(direction)
  }
  return chosen.map((direction, index) => treeGeometriesAtDirection(direction, TREE_SEED_OFFSET + index, terrainRadiusAt(direction) - 0.05))
}
