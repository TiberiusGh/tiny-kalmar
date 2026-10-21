import { createFlamingoRig } from './flamingoRig'
import { createLemurRig, createMacaqueRig } from './primateRigs'
import { createTigerRig } from './tigerRig'
import { createZebraRig } from './zebraRig'
import type { CreatureRig } from './quadrupedRig'
import { createSheepRig } from './sheepRig'
import type { Temperament } from './wanderer'

export type Species = 'sheep' | 'tiger' | 'zebra' | 'flamingo' | 'macaque' | 'lemur'

export interface SpeciesProfile {
  temperament: Temperament
  separation: number
  createRig(seed: number): CreatureRig
}

const SHEEP_SCALE_VARIATION = 0.12

function sheepScale(seed: number) {
  return 1 + (((seed * 37) % 11) / 10 - 0.5) * SHEEP_SCALE_VARIATION
}

export const speciesProfiles: Record<Species, SpeciesProfile> = {
  sheep: {
    temperament: {
      walkSpeed: 0.32,
      turnRate: 1.4,
      radius: 0.3,
      route: 'roam',
      destinationDistance: { minimum: 0.5, maximum: 1.4 },
      rests: [
        { activity: 'grazing', weight: 10, minimumSeconds: 6, maximumSeconds: 14 },
        { activity: 'looking', weight: 2, minimumSeconds: 2, maximumSeconds: 4 },
        { activity: 'standing', weight: 1, minimumSeconds: 2, maximumSeconds: 5 },
      ],
      restChance: 1,
    },
    separation: 0.48,
    createRig: (seed) => createSheepRig(sheepScale(seed)),
  },
  zebra: {
    temperament: {
      walkSpeed: 0.45,
      turnRate: 1.2,
      radius: 0.5,
      route: 'roam',
      destinationDistance: { minimum: 0.4, maximum: 1 },
      rests: [
        { activity: 'grazing', weight: 8, minimumSeconds: 8, maximumSeconds: 16 },
        { activity: 'looking', weight: 3, minimumSeconds: 3, maximumSeconds: 6 },
        { activity: 'standing', weight: 1, minimumSeconds: 2, maximumSeconds: 5 },
      ],
      restChance: 1,
    },
    separation: 1,
    createRig: createZebraRig,
  },
  tiger: {
    temperament: {
      walkSpeed: 0.9,
      turnRate: 2.2,
      radius: 0.45,
      route: 'pace',
      destinationDistance: { minimum: 0.8, maximum: 1.6 },
      rests: [
        { activity: 'standing', weight: 2, minimumSeconds: 1.5, maximumSeconds: 3 },
        { activity: 'looking', weight: 2, minimumSeconds: 2, maximumSeconds: 4 },
        { activity: 'sitting', weight: 3, minimumSeconds: 8, maximumSeconds: 18 },
      ],
      restChance: 0.4,
    },
    separation: 1.1,
    createRig: createTigerRig,
  },
  flamingo: {
    temperament: {
      walkSpeed: 0.12,
      turnRate: 1.5,
      radius: 0.12,
      route: 'roam',
      destinationDistance: { minimum: 0.2, maximum: 0.5 },
      rests: [
        { activity: 'grazing', weight: 4, minimumSeconds: 3, maximumSeconds: 6 },
        { activity: 'standing', weight: 5, minimumSeconds: 4, maximumSeconds: 9 },
        { activity: 'looking', weight: 3, minimumSeconds: 2, maximumSeconds: 4 },
      ],
      restChance: 1,
    },
    separation: 0.3,
    createRig: createFlamingoRig,
  },
  macaque: {
    temperament: {
      walkSpeed: 0.4,
      turnRate: 2.4,
      radius: 0.12,
      route: 'roam',
      destinationDistance: { minimum: 0.3, maximum: 0.9 },
      rests: [
        { activity: 'sitting', weight: 6, minimumSeconds: 6, maximumSeconds: 16 },
        { activity: 'grazing', weight: 3, minimumSeconds: 3, maximumSeconds: 7 },
        { activity: 'looking', weight: 3, minimumSeconds: 2, maximumSeconds: 4 },
        { activity: 'standing', weight: 1, minimumSeconds: 1.5, maximumSeconds: 3 },
      ],
      restChance: 1,
    },
    separation: 0.45,
    createRig: createMacaqueRig,
  },
  lemur: {
    temperament: {
      walkSpeed: 0.45,
      turnRate: 2.6,
      radius: 0.18,
      route: 'roam',
      destinationDistance: { minimum: 0.3, maximum: 1 },
      rests: [
        { activity: 'sitting', weight: 6, minimumSeconds: 6, maximumSeconds: 14 },
        { activity: 'looking', weight: 3, minimumSeconds: 2, maximumSeconds: 4 },
        { activity: 'standing', weight: 2, minimumSeconds: 1.5, maximumSeconds: 3 },
      ],
      restChance: 1,
    },
    separation: 0.4,
    createRig: createLemurRig,
  },
}
