import { Vector3 } from 'three'
import { terrainSampleAt } from './terrain'
import { distanceOutsidePaths } from './pathRoutes'
import { globeDirection, surfaceDistance } from './globe'
import { pockets, type Pocket, type PocketId } from './layout'
import { SEA_RADIUS } from '../projection'
import type { FootstepSurface } from '../../audio/footsteps'

const STANDING_ABOVE_GROUND_UNITS = 0.015
const WATER_MARGIN_UNITS = 0.05
const POCKET_INFLUENCE_START_UNITS = 4
const POCKET_INFLUENCE_RANGE_UNITS = 14
const WIND_BASE_STRENGTH = 0.35
const WIND_STRENGTH_RANGE = 0.65
const WIND_GULL_FLOOR = 0.4

const GULL_POCKETS: PocketId[] = [
  'kattrumpan',
  'university',
  'varvsholmen',
  'olandsbron',
  'badet',
  'farjestaden',
  'eketorp',
]

const BIRD_POCKETS: PocketId[] = [
  'slottet',
  'malmen',
  'manor',
  'alvaret',
  'stenso',
  'fredriksskans',
  'borgholm',
]

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum)
}

function closenessToNearestPocket(direction: Vector3, pocketIds: PocketId[]) {
  let nearestDistance = Infinity
  for (const pocketId of pocketIds) {
    const pocket: Pocket = pockets[pocketId]
    nearestDistance = Math.min(nearestDistance, surfaceDistance(direction, globeDirection(pocket)))
  }
  return clamp(1 - (nearestDistance - POCKET_INFLUENCE_START_UNITS) / POCKET_INFLUENCE_RANGE_UNITS, 0, 1)
}

export function footstepSurfaceAt(position: Vector3): FootstepSurface {
  if (position.length() < SEA_RADIUS + WATER_MARGIN_UNITS) return 'water'
  const direction = position.clone().normalize()
  const sample = terrainSampleAt(direction)
  if (position.length() - sample.radius > STANDING_ABOVE_GROUND_UNITS) return 'stone'
  if (distanceOutsidePaths(direction) < 0) return 'gravel'
  if (sample.surface === 'sand' || sample.surface === 'beach') return 'sand'
  return 'grass'
}

export function ambienceAmountsAt(position: Vector3) {
  const direction = position.clone().normalize()
  const gullAmount = closenessToNearestPocket(direction, GULL_POCKETS)
  const birdAmount = closenessToNearestPocket(direction, BIRD_POCKETS)
  const windStrength = clamp(
    WIND_BASE_STRENGTH + WIND_STRENGTH_RANGE * (1 - birdAmount) * Math.max(gullAmount, WIND_GULL_FLOOR),
    0,
    1,
  )
  return { windStrength, gullAmount, birdAmount }
}
