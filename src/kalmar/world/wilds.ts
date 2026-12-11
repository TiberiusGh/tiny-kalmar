import { Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { fractalNoise } from '../../planet/noise'
import { boulderRock, GRANITE, pebbleRock, groundPlacement, LIMESTONE, PINK_GRANITE, type RockPalette } from '../ground/rocks'
import { kitFern, kitMushrooms, kitShrub, kitWildflowers } from '../ground/kitPlants'
import { reedClump } from '../ground/wildPlants'
import { stableRandom } from '../meshParts'
import { SEA_RADIUS } from '../projection'
import { createSeededRandom } from '../../world/seededRandom'
import { globeDirection, surfaceDistance } from './globe'
import { pockets, type Pocket } from './layout'
import { isOnOland, meadowPlantings, randomDirection } from './meadow'
import { distanceOutsidePaths } from './pathRoutes'
import { isCliffCoast, terrainRadiusAt } from './terrain'
import { shoreAt } from './water'

export type WildKind = 'boulder' | 'shoreRock' | 'pebbles' | 'flowers' | 'fern' | 'mushrooms' | 'shrub' | 'reeds'

export interface WildFeature {
  kind: WildKind
  direction: Vector3
  reach: number
  geometries: BufferGeometry[]
}

interface Scatter {
  seed: number
  candidates: number
  limit: number
  spacing: number
  accepts(direction: Vector3): boolean
}

const SOLID_KINDS: WildKind[] = ['boulder', 'shoreRock']
const PATCH_FREQUENCY = 4.2
const LEVEL_PROBE_DISTANCE = 0.3
const LEVEL_TOLERANCE = 0.12
const TRUNK_CLEARANCE = 0.45
const ROCK_FOOTPRINT_SHARE = 0.8
const BOULDER_TREE_CLEARANCE = 1
const BOULDER_SATELLITE_GAP = 0.12
const ERRATIC_CHANCE = 0.1
const UNDERGROWTH_MINIMUM_DISTANCE = 0.45
const UNDERGROWTH_EXTRA_DISTANCE = 0.45
const REED_DEPTH_RANGE = { shallowest: 0.03, deepest: 0.2 }
const SAND_PEBBLE_RANGE = 0.65
const WATERLINE_ROCK_RANGE = 0.35

const pocketCentres = Object.values<Pocket>(pockets).map((pocket) => ({ direction: globeDirection(pocket), flatRadius: pocket.kit.flatRadius }))

function distanceOutsidePockets(direction: Vector3) {
  return Math.min(...pocketCentres.map((pocket) => surfaceDistance(direction, pocket.direction) - pocket.flatRadius))
}

function isInPatch(direction: Vector3, seed: number, threshold: number) {
  return fractalNoise(direction.x * PATCH_FREQUENCY, direction.y * PATCH_FREQUENCY, direction.z * PATCH_FREQUENCY, seed, 2) > threshold
}

function tangentOffset(direction: Vector3, angle: number, distance: number) {
  const reference = Math.abs(direction.y) > 0.99 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
  const east = new Vector3().crossVectors(reference, direction).normalize()
  const north = new Vector3().crossVectors(direction, east)
  const offset = east.multiplyScalar(Math.cos(angle)).addScaledVector(north, Math.sin(angle))
  return direction
    .clone()
    .addScaledVector(offset, distance / SEA_RADIUS)
    .normalize()
}

function isLevelGround(direction: Vector3) {
  const radii = [0, 1, 2, 3].map((quarter) => terrainRadiusAt(tangentOffset(direction, (quarter * Math.PI) / 2, LEVEL_PROBE_DISTANCE)))
  return Math.max(...radii) - Math.min(...radii) < LEVEL_TOLERANCE
}

function isDryMeadow(direction: Vector3, pocketClearance: number, pathClearance: number, shoreClearance: number) {
  if (distanceOutsidePockets(direction) < pocketClearance) return false
  if (distanceOutsidePaths(direction) < pathClearance) return false
  const shore = shoreAt(direction)
  return !shore || (!shore.isWater && shore.shoreDistance >= shoreClearance)
}

function scattered({ seed, candidates, limit, spacing, accepts }: Scatter) {
  const random = createSeededRandom(seed)
  const chosen: Vector3[] = []
  const spacingDot = Math.cos(spacing / SEA_RADIUS)
  for (let candidate = 0; candidate < candidates && chosen.length < limit; candidate++) {
    const direction = randomDirection(random)
    if (chosen.some((other) => direction.dot(other) > spacingDot)) continue
    if (accepts(direction)) chosen.push(direction)
  }
  return chosen
}

function placedFeature(kind: WildKind, direction: Vector3, geometries: BufferGeometry[], seed: number, reach: number, sink = 0): WildFeature {
  const up = direction.clone().normalize()
  const groundPoint = up.clone().multiplyScalar(terrainRadiusAt(up) - sink)
  const placement = groundPlacement(groundPoint, up, seed)
  return { kind, direction: up, reach, geometries: geometries.map((geometry) => geometry.applyMatrix4(placement)) }
}

function isClearOfTrees(direction: Vector3, trees: Vector3[], clearance: number) {
  return trees.every((tree) => surfaceDistance(direction, tree) > clearance)
}

function boulderPalette(seed: number): RockPalette {
  return stableRandom(seed * 7.3) < 0.3 ? PINK_GRANITE : GRANITE
}

function boulderWidth(seed: number) {
  if (stableRandom(seed * 1.3) < ERRATIC_CHANCE) return 0.85 + stableRandom(seed * 2.1) * 0.35
  return 0.3 + stableRandom(seed * 2.1) * 0.35
}

function boulder(direction: Vector3, width: number, seed: number, kind: WildKind = 'boulder', palette = boulderPalette(seed)) {
  const height = width * (0.65 + stableRandom(seed * 3.9) * 0.35)
  return placedFeature(kind, direction, [boulderRock(width, height, seed, palette)], seed, width * 1.25)
}

function satelliteStones(centre: Vector3, width: number, seed: number) {
  const count = Math.floor(stableRandom(seed * 4.7) * 3)
  return Array.from({ length: count }, (_, index) => {
    const stoneWidth = 0.1 + stableRandom(seed + index * 3.3) * 0.12
    const angle = stableRandom(seed + index * 5.1) * Math.PI * 2
    const direction = tangentOffset(centre, angle, width * 1.25 + stoneWidth * 1.25 + BOULDER_SATELLITE_GAP)
    return { direction, stoneWidth, stoneSeed: seed + index * 13.7 }
  })
    .filter(({ direction }) => isDryMeadow(direction, 1, 0.5, 0.8))
    .map(({ direction, stoneWidth, stoneSeed }) => boulder(direction, stoneWidth, stoneSeed))
}

function meadowBoulders(trees: Vector3[]) {
  const directions = scattered({
    seed: 501,
    candidates: 9000,
    limit: 80,
    spacing: 2.4,
    accepts: (direction) =>
      !isOnOland(direction) &&
      isInPatch(direction, 503, -0.05) &&
      isDryMeadow(direction, 1.2, 1.2, 1.2) &&
      isClearOfTrees(direction, trees, BOULDER_TREE_CLEARANCE) &&
      isLevelGround(direction),
  })
  const boulders = directions.flatMap((direction, index) => {
    const seed = 5000 + index * 7.1
    const width = boulderWidth(seed)
    return [boulder(direction, width, seed), ...satelliteStones(direction, width, seed)]
  })
  return boulders.filter(
    (feature) => isClearOfTrees(feature.direction, trees, feature.reach + TRUNK_CLEARANCE) && distanceOutsidePaths(feature.direction) > feature.reach,
  )
}

function isAtWaterline(direction: Vector3) {
  const shore = shoreAt(direction)
  return shore !== null && shore.shoreDistance < WATERLINE_ROCK_RANGE
}

function waterlineRocks() {
  const directions = scattered({
    seed: 511,
    candidates: 45000,
    limit: 90,
    spacing: 0.9,
    accepts: (direction) =>
      isInPatch(direction, 513, 0.05) && isAtWaterline(direction) && distanceOutsidePockets(direction) > 0.6 && distanceOutsidePaths(direction) > 0.8,
  })
  return directions.map((direction, index) => {
    const seed = 5500 + index * 3.3
    const palette = isOnOland(direction) ? LIMESTONE : boulderPalette(seed)
    return boulder(direction, 0.22 + stableRandom(seed * 1.7) * 0.3, seed, 'shoreRock', palette)
  })
}

function pebbleCluster(seed: number) {
  const count = 3 + Math.floor(stableRandom(seed * 1.9) * 3)
  const pebbles = Array.from({ length: count }, (_, index) => {
    const width = 0.05 + stableRandom(seed + index * 2.3) * 0.07
    const angle = (index / count) * Math.PI * 2 + stableRandom(seed + index) * 0.7
    const distance = index === 0 ? 0 : 0.12 + stableRandom(seed + index * 4.1) * 0.12
    const rock = pebbleRock(width, width * 0.6, seed + index * 9.1, boulderPalette(seed + index))
    return rock.translate(Math.cos(angle) * distance, 0, Math.sin(angle) * distance)
  })
  return mergeGeometries(pebbles)
}

function isSandyShore(direction: Vector3) {
  const shore = shoreAt(direction)
  if (!shore || shore.isWater || shore.shoreDistance > SAND_PEBBLE_RANGE) return false
  return !isCliffCoast(direction)
}

function shorePebbles() {
  const directions = scattered({
    seed: 521,
    candidates: 45000,
    limit: 150,
    spacing: 0.8,
    accepts: (direction) =>
      isInPatch(direction, 523, -0.1) && isSandyShore(direction) && distanceOutsidePockets(direction) > 0.4 && distanceOutsidePaths(direction) > 0.5,
  })
  return directions.map((direction, index) => placedFeature('pebbles', direction, [pebbleCluster(5800 + index)], 5800 + index, 0.3))
}

function isShallowReedWater(direction: Vector3) {
  if (!shoreAt(direction)?.isWater || isCliffCoast(direction)) return false
  const depth = SEA_RADIUS - terrainRadiusAt(direction)
  return depth > REED_DEPTH_RANGE.shallowest && depth < REED_DEPTH_RANGE.deepest
}

function reedBeds() {
  const directions = scattered({
    seed: 531,
    candidates: 50000,
    limit: 240,
    spacing: 0.32,
    accepts: (direction) =>
      isInPatch(direction, 533, 0.08) && isShallowReedWater(direction) && distanceOutsidePockets(direction) > 0.3 && distanceOutsidePaths(direction) > 0.6,
  })
  return directions.map((direction, index) => placedFeature('reeds', direction, [reedClump(6100 + index)], 6100 + index, 0.3))
}

function meadowFlowers() {
  const directions = scattered({
    seed: 541,
    candidates: 30000,
    limit: 260,
    spacing: 0.55,
    accepts: (direction) => isInPatch(direction, 543, 0.05) && isDryMeadow(direction, 0.8, 0.5, 1) && isLevelGround(direction),
  })
  return directions.map((direction, index) => placedFeature('flowers', direction, kitWildflowers(6500 + index), 6500 + index, 0.15))
}

function undergrowthPiece(direction: Vector3, seed: number): WildFeature {
  const roll = stableRandom(seed * 2.9)
  if (roll < 0.45) return placedFeature('fern', direction, kitFern(seed), seed, 0.45)
  if (roll < 0.7) return placedFeature('mushrooms', direction, kitMushrooms(), seed, 0.15)
  return placedFeature('shrub', direction, kitShrub(seed), seed, 0.3)
}

function groveUndergrowth(trees: Vector3[]) {
  return trees.flatMap((tree, treeIndex) => {
    const count = 1 + Math.floor(stableRandom(treeIndex * 3.1 + 7) * 3)
    return Array.from({ length: count }, (_, index) => {
      const seed = 7000 + treeIndex * 5 + index
      const distance = UNDERGROWTH_MINIMUM_DISTANCE + stableRandom(seed * 1.7) * UNDERGROWTH_EXTRA_DISTANCE
      return tangentOffset(tree, stableRandom(seed * 2.3) * Math.PI * 2 + index * 2.1, distance)
    })
      .filter((direction) => isDryMeadow(direction, 0.6, 0.45, 0.8) && isClearOfTrees(direction, trees, TRUNK_CLEARANCE) && isLevelGround(direction))
      .map((direction, index) => undergrowthPiece(direction, 7000 + treeIndex * 5 + index))
  })
}

function allWildFeatures() {
  const trees = meadowPlantings().map((planting) => planting.direction)
  return [...meadowBoulders(trees), ...waterlineRocks(), ...shorePebbles(), ...reedBeds(), ...meadowFlowers(), ...groveUndergrowth(trees)]
}

let cachedFeatures: WildFeature[] | null = null

export function wildFeatures() {
  if (!cachedFeatures) cachedFeatures = allWildFeatures()
  return cachedFeatures
}

export function isSolidWildFeature(feature: WildFeature) {
  return SOLID_KINDS.includes(feature.kind)
}

let cachedRockFootprints: { direction: Vector3; minimumDot: number }[] | null = null

function rockFootprints() {
  if (!cachedRockFootprints)
    cachedRockFootprints = wildFeatures()
      .filter(isSolidWildFeature)
      .map((feature) => ({ direction: feature.direction, minimumDot: Math.cos((feature.reach * ROCK_FOOTPRINT_SHARE) / SEA_RADIUS) }))
  return cachedRockFootprints
}

export function isUnderWildRock(direction: Vector3) {
  return rockFootprints().some((footprint) => direction.dot(footprint.direction) > footprint.minimumDot)
}
