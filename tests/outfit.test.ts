import { beforeEach, describe, expect, test } from 'vitest'
import { DEFAULT_OUTFIT, loadOutfit, randomOutfit, sanitizeOutfit, saveOutfit } from '../src/character/outfit'

const NEW_PLAYER_COUNT = 30
const MINIMUM_DISTINCT_OUTFITS = 20

function memoryStorage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
    clear: () => values.clear(),
    get length() {
      return values.size
    },
    key: (index: number) => [...values.keys()][index] ?? null,
  }
}

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', { value: memoryStorage(), configurable: true })
})

describe('outfits for new players', () => {
  test('differ from player to player', () => {
    const outfits = Array.from({ length: NEW_PLAYER_COUNT }, () => {
      localStorage.clear()
      return JSON.stringify(loadOutfit())
    })
    expect(new Set(outfits).size).toBeGreaterThanOrEqual(MINIMUM_DISTINCT_OUTFITS)
  })

  test('are not the default outfit every time', () => {
    const outfits = Array.from({ length: NEW_PLAYER_COUNT }, () => JSON.stringify(loadOutfit()))
    expect(outfits.every((outfit) => outfit === JSON.stringify(DEFAULT_OUTFIT))).toBe(false)
  })

  test('are rolled again on the next visit until the player picks one', () => {
    const firstVisit = JSON.stringify(loadOutfit())
    const laterVisits = Array.from({ length: 10 }, () => JSON.stringify(loadOutfit()))
    expect(laterVisits.some((outfit) => outfit !== firstVisit)).toBe(true)
    expect(localStorage.length).toBe(0)
  })

  test('only use valid parts and colours', () => {
    for (let index = 0; index < NEW_PLAYER_COUNT; index++) {
      const outfit = randomOutfit()
      expect(sanitizeOutfit(outfit, DEFAULT_OUTFIT)).toEqual(outfit)
    }
  })
})

describe('a chosen outfit', () => {
  test('is kept between visits', () => {
    const chosen = randomOutfit()
    saveOutfit(chosen)
    expect(loadOutfit()).toEqual(chosen)
    expect(loadOutfit()).toEqual(chosen)
  })
})
