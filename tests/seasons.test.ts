import { describe, expect, test } from 'vitest'
import { applySeason, seasonOfMonth, seasonUniforms } from '../src/render/season'
import { wrappedIntoVolume } from '../src/render/snowfall'

describe('seasons', () => {
  test('follow the Swedish calendar', () => {
    expect([0, 1, 11].map(seasonOfMonth)).toEqual(['winter', 'winter', 'winter'])
    expect(seasonOfMonth(3)).toBe('spring')
    expect(seasonOfMonth(6)).toBe('summer')
    expect(seasonOfMonth(9)).toBe('autumn')
  })

  test('only winter brings snow and only autumn turns the leaves', () => {
    applySeason('winter')
    expect(seasonUniforms.snowCover.value).toBe(1)
    expect(seasonUniforms.autumnTint.value).toBe(0)
    applySeason('autumn')
    expect(seasonUniforms.snowCover.value).toBe(0)
    expect(seasonUniforms.autumnTint.value).toBe(1)
    applySeason('summer')
    expect(seasonUniforms.snowCover.value + seasonUniforms.autumnTint.value).toBe(0)
  })

  test('snowflakes that fall out of the volume around the camera come back in at the top', () => {
    expect(wrappedIntoVolume(-14, 26)).toBeCloseTo(12)
    expect(wrappedIntoVolume(3, 26)).toBeCloseTo(3)
    expect(wrappedIntoVolume(13.5, 26)).toBeCloseTo(-12.5)
  })
})
