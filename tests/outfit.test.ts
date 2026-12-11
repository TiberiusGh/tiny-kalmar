import { beforeEach, describe, expect, test } from 'vitest'
import { npcDefinitions } from '../src/gameplay/content'
import { townsfolkOutfit } from '../src/gameplay/townsfolk'
import { findPart, PART_SLOTS } from '../src/character/avatarCatalog'
import {
  DEFAULT_OUTFIT,
  GENDERS,
  loadOutfit,
  parseOutfitJson,
  randomOutfit,
  sanitizeOutfit,
  saveOutfit,
  seededOutfit,
  switchGender,
  type Outfit,
} from '../src/character/outfit'

const TOWNSFOLK_SAMPLE = 10
const MINIMUM_GENDER_SHARE = 0.3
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

function expectConsistent(outfit: Outfit) {
  PART_SLOTS.forEach((slot) => {
    const onlyFor = findPart(slot, outfit[slot])!.onlyFor
    if (onlyFor !== undefined) expect(onlyFor, `${slot} ${outfit[slot]}`).toBe(outfit.gender)
  })
}

function withoutGender(outfit: Outfit) {
  const { gender: _gender, ...oldOutfit } = outfit
  return oldOutfit
}

const womanWearingCropTop: Outfit = { ...DEFAULT_OUTFIT, gender: 'women', head: 'head-bob', top: 'top-crop', bottom: 'bottom-skirt' }

describe('crop top is women only', () => {
  test('crop top is marked as women only in the catalog', () => {
    expect(findPart('top', 'top-crop')!.onlyFor).toBe('women')
  })

  test('random outfits are always consistent and never put a crop top on a man', () => {
    for (let attempt = 0; attempt < 500; attempt++) {
      const outfit = randomOutfit()
      expectConsistent(outfit)
      if (outfit.top === 'top-crop') expect(outfit.gender).toBe('women')
    }
  })

  test('random outfits include both genders', () => {
    const genders = new Set(Array.from({ length: 100 }, () => randomOutfit().gender))
    expect([...genders].sort()).toEqual([...GENDERS].sort())
  })

  test('seeded outfits are stable and consistent', () => {
    expect(seededOutfit('npc-a')).toEqual(seededOutfit('npc-a'))
    expectConsistent(seededOutfit('npc-b'))
  })

  test('sanitizing removes a crop top from a man', () => {
    const outfit = sanitizeOutfit({ ...DEFAULT_OUTFIT, gender: 'men', top: 'top-crop' }, DEFAULT_OUTFIT)
    expect(outfit.gender).toBe('men')
    expect(outfit.top).not.toBe('top-crop')
    expectConsistent(outfit)
  })

  test('switching a woman wearing a crop top to a man replaces it', () => {
    const man = switchGender(womanWearingCropTop, 'men')
    expect(man.gender).toBe('men')
    expectConsistent(man)
    expect(man.top).not.toBe('top-crop')
    expect(man.bottom).not.toBe('bottom-skirt')
  })

  test('switching keeps parts that fit both bodies and the colors', () => {
    const man = { ...DEFAULT_OUTFIT, top: 'top-tee', shoes: 'shoes-boots', topColor: '#e8524a' }
    const woman = switchGender(man, 'women')
    expect(woman.gender).toBe('women')
    expect(woman.top).toBe('top-tee')
    expect(woman.shoes).toBe('shoes-boots')
    expect(woman.topColor).toBe('#e8524a')
    expectConsistent(woman)
  })
})

describe('outfits without a gender', () => {
  test('an old outfit with only shared parts loads as the fallback gender', () => {
    const loaded = sanitizeOutfit({ ...withoutGender(DEFAULT_OUTFIT), head: 'head-bob', top: 'top-tee' }, womanWearingCropTop)
    expect(loaded.gender).toBe('women')
    expect(loaded.top).toBe('top-tee')
    expectConsistent(loaded)
  })

  test('an old outfit wearing a crop top is inferred to be a woman', () => {
    const loaded = parseOutfitJson(JSON.stringify({ ...withoutGender(DEFAULT_OUTFIT), top: 'top-crop' }))
    expect(loaded.gender).toBe('women')
    expect(loaded.top).toBe('top-crop')
    expectConsistent(loaded)
  })

  test('an old outfit with a man head is inferred to be a man', () => {
    const loaded = sanitizeOutfit({ ...withoutGender(DEFAULT_OUTFIT), head: 'head-beard' }, womanWearingCropTop)
    expect(loaded.gender).toBe('men')
    expectConsistent(loaded)
  })

  test('a fallback for the other gender never leaks invalid parts', () => {
    const loaded = sanitizeOutfit({ gender: 'men' }, womanWearingCropTop)
    expect(loaded.gender).toBe('men')
    expectConsistent(loaded)
  })

  test('an unknown gender is ignored and bad input falls back safely', () => {
    expect(parseOutfitJson('{"gender":"alien","top":"top-crop"}').gender).toBe('women')
    expect(sanitizeOutfit(null, DEFAULT_OUTFIT)).toEqual(DEFAULT_OUTFIT)
  })

  test('a saved outfit round trips', () => {
    const outfit = randomOutfit()
    expect(parseOutfitJson(JSON.stringify(outfit))).toEqual(outfit)
  })
})

describe('people in town', () => {
  test('quest NPCs wear parts that fit their gender', () => {
    for (const definition of npcDefinitions) {
      const outfit = { ...seededOutfit(definition.id), ...definition.outfit } as Outfit
      PART_SLOTS.forEach((slot) => {
        const onlyFor = findPart(slot, outfit[slot])!.onlyFor
        if (onlyFor !== undefined) expect(onlyFor, `${definition.id} ${slot} ${outfit[slot]}`).toBe(outfit.gender)
      })
    }
  })

  test('quest NPCs include both men and women', () => {
    const genders = new Set(npcDefinitions.map((definition) => definition.outfit?.gender))
    expect(genders.has('men') && genders.has('women')).toBe(true)
  })

  test('townsfolk are a mix of men and women', () => {
    const genders = Array.from({ length: TOWNSFOLK_SAMPLE }, (_, index) => townsfolkOutfit(index).gender)
    const womenShare = genders.filter((gender) => gender === 'women').length / genders.length
    expect(womenShare).toBeGreaterThan(MINIMUM_GENDER_SHARE)
    expect(womenShare).toBeLessThan(1 - MINIMUM_GENDER_SHARE)
  })
})
