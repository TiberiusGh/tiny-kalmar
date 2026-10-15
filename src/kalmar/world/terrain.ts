import { MathUtils, Vector3 } from 'three'
import { fractalNoise } from '../../planet/noise'
import { LAND_TOP_RADIUS, SEA_FLOOR_RADIUS } from '../projection'
import { globeDirection, surfaceDistance } from './globe'
import { pockets, type Pocket } from './layout'
import { distanceOutsidePaths } from './pathRoutes'
import { shoreAt } from './water'

export type SurfaceKind = 'seabed' | 'beach' | 'sand' | 'meadow' | 'hill'

export interface TerrainSample {
  radius: number
  surface: SurfaceKind
}

export const BEACH_WIDTH = 1.5
const SAND_STRIP_WIDTH = 0.7
const BEACH_SHARE_OF_RADIUS = 0.3
const MINIMUM_BEACH_WIDTH = 0.35
const HILL_HEIGHT = 2.6
const HILL_FREQUENCY = 2.6
const HILL_SEED = 41
const HILL_OCTAVES = 3
const HILL_RAMP_UNITS = 4
const POCKET_MARGIN_UNITS = 1
const PATH_MARGIN_UNITS = 0.6
const SHORE_MARGIN_UNITS = 1
const HILL_SURFACE_THRESHOLD = 0.35
const TERRACE_STEP = 0.45
const RISER_SHARE = 0.25
const CLIFF_FREQUENCY = 2.1
const CLIFF_SEED = 63
const CLIFF_THRESHOLD = 0.56
const CLIFF_BEACH_WIDTH = 0.22

const pocketCentres = Object.values<Pocket>(pockets).map((pocket) => ({ direction: globeDirection(pocket), flatRadius: pocket.kit.flatRadius }))

function distanceOutsidePockets(direction: Vector3) {
  return Math.min(...pocketCentres.map((pocket) => surfaceDistance(direction, pocket.direction) - pocket.flatRadius))
}

function rampFrom(distance: number, margin: number) {
  return MathUtils.smoothstep(distance, margin, margin + HILL_RAMP_UNITS)
}

function hillStrength(direction: Vector3, shoreDistance: number) {
  const pocketRamp = rampFrom(distanceOutsidePockets(direction), POCKET_MARGIN_UNITS)
  if (pocketRamp === 0) return 0
  const shoreRamp = rampFrom(shoreDistance, SHORE_MARGIN_UNITS)
  if (shoreRamp === 0) return 0
  return Math.min(pocketRamp, shoreRamp, rampFrom(distanceOutsidePaths(direction), PATH_MARGIN_UNITS))
}

function hillHeight(direction: Vector3) {
  const noise = fractalNoise(direction.x * HILL_FREQUENCY, direction.y * HILL_FREQUENCY, direction.z * HILL_FREQUENCY, HILL_SEED, HILL_OCTAVES)
  return Math.max(0, noise) * HILL_HEIGHT
}

function beachWidthFor(bodyRadius: number) {
  return MathUtils.clamp(bodyRadius * BEACH_SHARE_OF_RADIUS, MINIMUM_BEACH_WIDTH, BEACH_WIDTH)
}

function terraced(height: number) {
  const level = height / TERRACE_STEP
  const floorLevel = Math.floor(level)
  const riser = MathUtils.smoothstep(level - floorLevel, 1 - RISER_SHARE, 1)
  return (floorLevel + riser) * TERRACE_STEP
}

export function isCliffCoast(direction: Vector3) {
  return fractalNoise(direction.x * CLIFF_FREQUENCY, direction.y * CLIFF_FREQUENCY, direction.z * CLIFF_FREQUENCY, CLIFF_SEED, 2) > CLIFF_THRESHOLD
}

function waterSample(direction: Vector3, shoreDistance: number, bodyRadius: number): TerrainSample {
  const beachWidth = isCliffCoast(direction) ? CLIFF_BEACH_WIDTH : beachWidthFor(bodyRadius)
  if (shoreDistance >= beachWidth) return { radius: SEA_FLOOR_RADIUS, surface: 'seabed' }
  return { radius: MathUtils.lerp(LAND_TOP_RADIUS, SEA_FLOOR_RADIUS, shoreDistance / beachWidth), surface: 'beach' }
}

function landSample(direction: Vector3, shoreDistance: number): TerrainSample {
  if (shoreDistance < SAND_STRIP_WIDTH && !isCliffCoast(direction)) return { radius: LAND_TOP_RADIUS, surface: 'sand' }
  const height = terraced(hillStrength(direction, shoreDistance) * hillHeight(direction))
  return { radius: LAND_TOP_RADIUS + height, surface: height > HILL_SURFACE_THRESHOLD ? 'hill' : 'meadow' }
}

export function terrainSampleAt(direction: Vector3): TerrainSample {
  const unitDirection = direction.clone().normalize()
  const shore = shoreAt(unitDirection)
  if (shore?.isWater) return waterSample(unitDirection, shore.shoreDistance, shore.bodyRadius)
  return landSample(unitDirection, shore?.shoreDistance ?? Infinity)
}

export function terrainRadiusAt(direction: Vector3) {
  return terrainSampleAt(direction).radius
}
