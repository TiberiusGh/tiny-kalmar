import { Color, ConeGeometry, DodecahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { fractalNoise } from '../../planet/noise'
import { createSeededRandom } from '../../world/seededRandom'
import { bushGeometriesAtDirection, treeGeometriesAtDirection } from '../ground/trees'
import { globeDirection, placementAxes, surfaceDistance, unitsInFrame } from './globe'
import { paintedGeometry, stableRandom } from '../meshParts'
import { ISLAND_STRAIGHT_HALF_LENGTH, STRAIT_CENTRE_OFFSET, STRAIT_HALF_WIDTH } from './pockets/kalmarsund'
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
const JUNIPER_COLOR = new Color('#3f6b45')
const LIMESTONE_COLOR = new Color('#b9b5a8')
const STONE_CHANCE = 0.3
const BUSH_CHANCE = 0.45
const BUSH_DISTANCE = 0.75
const GRASS_CANDIDATE_COUNT = 60000
const GRASS_POCKET_CLEARANCE = 0.6
const GRASS_PATH_CLEARANCE = 0.35
const GRASS_SHORE_CLEARANCE = 1
const GRASS_TUFT_SIZE = 3
const GRASS_TUFT_RADIUS = 0.18
const GRASS_LIFT = 0.02
const islandAxes = placementAxes(pockets.kalmarsund)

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

function isOnOland(direction: Vector3) {
  const [across, along] = unitsInFrame(islandAxes, direction)
  const insideStraight = Math.abs(across) < STRAIT_CENTRE_OFFSET - STRAIT_HALF_WIDTH && Math.abs(along) <= ISLAND_STRAIGHT_HALF_LENGTH
  const capCentre = Math.sign(along) * ISLAND_STRAIGHT_HALF_LENGTH
  const insideCap = Math.hypot(across, along - capCentre) < STRAIT_CENTRE_OFFSET - STRAIT_HALF_WIDTH
  return insideStraight || insideCap
}

function placedOnGround(direction: Vector3, seed: number) {
  const up = direction.clone().normalize()
  const lean = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), up)
  const turn = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), stableRandom(seed) * Math.PI * 2)
  const scale = 0.7 + stableRandom(seed * 1.7) * 0.6
  return new Matrix4().compose(up.clone().multiplyScalar(terrainRadiusAt(up) - 0.05), lean.multiply(turn), new Vector3(scale, scale, scale))
}

function alvarPlant(direction: Vector3, seed: number) {
  const isStone = stableRandom(seed * 3.1) < STONE_CHANCE
  const shape = isStone ? new DodecahedronGeometry(0.35, 0).scale(1, 0.55, 1).translate(0, 0.12, 0) : new ConeGeometry(0.32, 1.3, 6).translate(0, 0.65, 0)
  const geometry = shape.toNonIndexed().applyMatrix4(placedOnGround(direction, seed))
  geometry.deleteAttribute('uv')
  return paintedGeometry(geometry, isStone ? LIMESTONE_COLOR : JUNIPER_COLOR)
}

function chosenTreeDirections() {
  const random = createSeededRandom(GROVE_SEED)
  const chosen: Vector3[] = []
  for (let candidate = 0; candidate < CANDIDATE_COUNT && chosen.length < MAXIMUM_TREE_COUNT; candidate++) {
    const direction = randomDirection(random)
    if (!isClearMeadow(direction) || !isSpacedFrom(chosen, direction)) continue
    if (!isInGrove(direction) && distanceToNearestContent(direction, chosen) < LONELY_DISTANCE) continue
    chosen.push(direction)
  }
  return chosen.filter((direction) => !isOnOland(direction))
}

function bushDirectionBeside(direction: Vector3, seed: number) {
  const angle = stableRandom(seed * 8.1) * Math.PI * 2
  const sideways = new Vector3().crossVectors(direction, new Vector3(0, 1, 0)).normalize()
  const forward = new Vector3().crossVectors(sideways, direction)
  const offset = sideways.multiplyScalar(Math.cos(angle)).addScaledVector(forward, Math.sin(angle))
  return direction.clone().addScaledVector(offset, BUSH_DISTANCE / terrainRadiusAt(direction)).normalize()
}

export function meadowTreeGeometries() {
  return chosenTreeDirections().flatMap((direction, index) => {
    const seed = TREE_SEED_OFFSET + index
    const tree = treeGeometriesAtDirection(direction, seed, terrainRadiusAt(direction) - 0.05)
    if (stableRandom(seed * 4.7) > BUSH_CHANCE) return [tree]
    const bushDirection = bushDirectionBeside(direction, seed)
    if (!isClearMeadow(bushDirection)) return [tree]
    return [tree, bushGeometriesAtDirection(bushDirection, seed, terrainRadiusAt(bushDirection) - 0.05)]
  })
}

function isOpenForGrass(direction: Vector3) {
  if (pocketCentres.some((pocket) => surfaceDistance(direction, pocket.direction) < pocket.flatRadius + GRASS_POCKET_CLEARANCE)) return false
  const shore = shoreAt(direction)
  if (shore && (shore.isWater || shore.shoreDistance < GRASS_SHORE_CLEARANCE)) return false
  return distanceOutsidePaths(direction) > GRASS_PATH_CLEARANCE
}

function grassTuft(centre: Vector3, random: ReturnType<typeof createSeededRandom>) {
  return Array.from({ length: GRASS_TUFT_SIZE }, () => {
    const up = centre.clone().add(new Vector3(random.range(-1, 1), random.range(-1, 1), random.range(-1, 1)).multiplyScalar(GRASS_TUFT_RADIUS / terrainRadiusAt(centre))).normalize()
    return { position: up.clone().multiplyScalar(terrainRadiusAt(up) + GRASS_LIFT), up }
  })
}

export function meadowGrassRoots() {
  const random = createSeededRandom(GROVE_SEED + 2)
  const tufts: Vector3[] = []
  for (let candidate = 0; candidate < GRASS_CANDIDATE_COUNT; candidate++) {
    const direction = randomDirection(random)
    if (isOpenForGrass(direction)) tufts.push(direction)
  }
  return tufts.flatMap((tuft) => grassTuft(tuft, random))
}

export function alvarGeometries() {
  const random = createSeededRandom(GROVE_SEED + 1)
  const chosen: Vector3[] = []
  for (let candidate = 0; candidate < CANDIDATE_COUNT; candidate++) {
    const direction = randomDirection(random)
    if (!isOnOland(direction) || !isClearMeadow(direction) || !isSpacedFrom(chosen, direction)) continue
    chosen.push(direction)
  }
  return chosen.map((direction, index) => alvarPlant(direction, TREE_SEED_OFFSET + 5000 + index))
}
