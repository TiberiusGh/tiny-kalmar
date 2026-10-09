import type { Vector3 } from 'three'
import type { GrassRoot } from '../../world/grass'
import { LAND_TOP_RADIUS, localToDirection } from '../projection'
import { kalmarWorld, type LocalPoint } from '../worldData'
import { scatterInAreas } from './parkScatter'

const LAWN_HEIGHT = 0.04
const GRASS_SEED = 4101
const GRASS_BLADES_PER_SQUARE_METRE = 0.25
const TREE_SEED = 9203
const TREES_PER_SQUARE_METRE = 0.0015
const TREE_SPACING_METRES = 26

export function parkTreePoints(): LocalPoint[] {
  return scatterInAreas(kalmarWorld.grassAreas, {
    seed: TREE_SEED,
    pointsPerSquareMetre: TREES_PER_SQUARE_METRE,
    minimumSpacingMetres: TREE_SPACING_METRES,
  })
}

export function parkGrassRoots(): GrassRoot[] {
  const points = scatterInAreas(kalmarWorld.grassAreas, {
    seed: GRASS_SEED,
    pointsPerSquareMetre: GRASS_BLADES_PER_SQUARE_METRE,
    minimumSpacingMetres: 0,
  })
  return points.map((point) => {
    const up: Vector3 = localToDirection(point)
    return { position: up.clone().multiplyScalar(LAND_TOP_RADIUS + LAWN_HEIGHT), up }
  })
}
