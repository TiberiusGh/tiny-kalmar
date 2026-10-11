import type { Accessory } from './accessoryCatalog'
import { playerPartIdsFor, type PartSlot } from './avatarCatalog'

export interface Outfit {
  skinColor: string
  head: string
  hairColor: string
  top: string
  topColor: string
  bottom: string
  bottomColor: string
  shoes: string
  shoesColor: string
  accessories?: Accessory[]
  hidesScalpHair?: boolean
}

export type ColorKey = 'skinColor' | 'hairColor' | 'topColor' | 'bottomColor' | 'shoesColor'

export const SKIN_COLORS = ['#f7d7bd', '#ecbc8f', '#d79c6a', '#bd8152', '#a26c45', '#8a5a3a']
const EARLIER_SKIN_COLORS = [['#ffdcb8', '#f1c27d', '#d9a066', '#b9794b', '#8d5524', '#5c3a21'], ['#f7d7bd', '#ecbc8f', '#d49a67', '#b57a4c', '#93603d', '#764a30']]
export const HAIR_COLORS = ['#2b1d14', '#5a3825', '#a0522d', '#e0b050', '#d9d9d9', '#c0392b', '#3a7bd5', '#e76fa8']
export const TOP_COLORS = ['#e8524a', '#f4a742', '#f2d64b', '#5cb85c', '#3fb8af', '#4a90e2', '#8e6bd8', '#f2f2f2', '#33333d']
export const BOTTOM_COLORS = ['#2f4a7a', '#33333d', '#6b4f3a', '#7a8a5a', '#c9b79c', '#8a3b5e']
export const SHOES_COLORS = ['#f2f2f2', '#33333d', '#c0392b', '#f2c94c', '#3a7bd5']

export const COLOR_PALETTES: Record<ColorKey, string[]> = {
  skinColor: SKIN_COLORS,
  hairColor: HAIR_COLORS,
  topColor: TOP_COLORS,
  bottomColor: BOTTOM_COLORS,
  shoesColor: SHOES_COLORS,
}

const STORAGE_KEY = 'tinyPlanet.outfit'
const LEGACY_COLOR_KEYS: Partial<Record<ColorKey, string>> = { topColor: 'shirtColor', bottomColor: 'pantsColor', shoesColor: 'shoeColor' }

export const DEFAULT_OUTFIT: Outfit = {
  skinColor: SKIN_COLORS[1],
  head: playerPartIdsFor('head')[0],
  hairColor: HAIR_COLORS[1],
  top: playerPartIdsFor('top')[0],
  topColor: TOP_COLORS[5],
  bottom: playerPartIdsFor('bottom')[0],
  bottomColor: BOTTOM_COLORS[0],
  shoes: playerPartIdsFor('shoes')[0],
  shoesColor: SHOES_COLORS[0],
}

function pickRandom<T>(options: T[]): T {
  return options[Math.floor(Math.random() * options.length)]
}

export function randomOutfit(): Outfit {
  return {
    skinColor: pickRandom(SKIN_COLORS),
    head: pickRandom(playerPartIdsFor('head')),
    hairColor: pickRandom(HAIR_COLORS),
    top: pickRandom(playerPartIdsFor('top')),
    topColor: pickRandom(TOP_COLORS),
    bottom: pickRandom(playerPartIdsFor('bottom')),
    bottomColor: pickRandom(BOTTOM_COLORS),
    shoes: pickRandom(playerPartIdsFor('shoes')),
    shoesColor: pickRandom(SHOES_COLORS),
  }
}

function hashText(text: string) {
  let hash = 2166136261
  for (let index = 0; index < text.length; index++) hash = Math.imul(hash ^ text.charCodeAt(index), 16777619)
  return hash >>> 0
}

function seededRandom(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

export function seededOutfit(seedText: string): Outfit {
  const originalRandom = Math.random
  // randomOutfit takes no seed, so swap Math.random to keep each NPC's look stable across reloads
  Math.random = seededRandom(hashText(seedText))
  try {
    return randomOutfit()
  } finally {
    Math.random = originalRandom
  }
}

function validChoice(value: unknown, options: string[], fallback: string) {
  if (typeof value !== 'string') return fallback
  return options.includes(value) ? value : fallback
}

function validColor(source: Record<string, unknown>, key: ColorKey, fallback: Outfit) {
  const legacyKey = LEGACY_COLOR_KEYS[key]
  const value = source[key] ?? (legacyKey ? source[legacyKey] : undefined)
  return validChoice(value, COLOR_PALETTES[key], fallback[key])
}

function validPart(source: Record<string, unknown>, slot: PartSlot, fallback: Outfit) {
  return validChoice(source[slot], playerPartIdsFor(slot), fallback[slot])
}

function currentSkinColor(color: unknown) {
  for (const palette of EARLIER_SKIN_COLORS) {
    const index = palette.indexOf(String(color))
    if (index >= 0) return SKIN_COLORS[index]
  }
  return color
}

export function sanitizeOutfit(value: unknown, fallback: Outfit): Outfit {
  if (typeof value !== 'object' || value === null) return fallback
  const source = value as Record<string, unknown>
  return {
    skinColor: validColor({ ...source, skinColor: currentSkinColor(source.skinColor) }, 'skinColor', fallback),
    head: validPart(source, 'head', fallback),
    hairColor: validColor(source, 'hairColor', fallback),
    top: validPart(source, 'top', fallback),
    topColor: validColor(source, 'topColor', fallback),
    bottom: validPart(source, 'bottom', fallback),
    bottomColor: validColor(source, 'bottomColor', fallback),
    shoes: validPart(source, 'shoes', fallback),
    shoesColor: validColor(source, 'shoesColor', fallback),
  }
}

export function parseOutfitJson(outfitJson: string): Outfit {
  try {
    return sanitizeOutfit(JSON.parse(outfitJson), DEFAULT_OUTFIT)
  } catch {
    return DEFAULT_OUTFIT
  }
}

function readStoredOutfit(): unknown {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored === null ? null : JSON.parse(stored)
  } catch {
    return null
  }
}

export function saveOutfit(outfit: Outfit) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(outfit))
  } catch {
    return
  }
}

export function loadOutfit(): Outfit {
  const outfit = sanitizeOutfit(readStoredOutfit(), randomOutfit())
  saveOutfit(outfit)
  return outfit
}
