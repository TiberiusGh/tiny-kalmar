import { pick } from '../meshParts'
import { natureCrowns, natureSolid, type NatureModelName } from './natureModels'
import { FERN_COLORS, SHRUB_COLORS, TUFT_COLORS } from './wildPlants'

const FERN_HEIGHT = 0.42
const FLOWER_HEIGHT = 0.26
const MUSHROOM_HEIGHT = 0.14
const SHRUB_HEIGHT = 0.34
const FLOWER_MODELS: NatureModelName[] = ['Flower_3_Group', 'Flower_4_Group', 'Clover_1']
const SHRUB_MODELS: NatureModelName[] = ['Plant_1', 'Plant_7']

export function kitFern(seed: number) {
  return natureCrowns('Fern_1', FERN_HEIGHT, pick(FERN_COLORS, seed))
}

export function kitWildflowers(seed: number) {
  return natureCrowns(pick(FLOWER_MODELS, seed * 2.7), FLOWER_HEIGHT, pick(TUFT_COLORS, seed))
}

export function kitMushrooms() {
  return [natureSolid('Mushroom_Common', MUSHROOM_HEIGHT)]
}

export function kitShrub(seed: number) {
  return natureCrowns(pick(SHRUB_MODELS, seed * 1.9), SHRUB_HEIGHT, pick(SHRUB_COLORS, seed))
}
