import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { createKalmarWorld } from '../src/kalmar/world/world'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import { clusterCentres, findLampPositions, LAMP_LIGHT_COUNT, nearestLamps } from '../src/render/lampLights'

const MINIMUM_LAMP_COUNT = 40
const LOWEST_GLASS_HEIGHT = 0.8
const HIGHEST_GLASS_HEIGHT = 4

describe('lamp lights', () => {
  test('clusters the glass vertices of one lantern into one light', () => {
    const lantern = [new Vector3(0, 2, 0), new Vector3(0.1, 2.1, 0), new Vector3(-0.1, 2, 0.1)]
    const farLantern = [new Vector3(10, 2, 0), new Vector3(10.1, 2, 0)]
    expect(clusterCentres([...lantern, ...farLantern])).toHaveLength(2)
  })

  test('picks the lamps closest to the player', () => {
    const lamps = [new Vector3(9, 0, 0), new Vector3(1, 0, 0), new Vector3(5, 0, 0)]
    expect(nearestLamps(lamps, new Vector3(), 2).map((lamp) => lamp.x)).toEqual([1, 5])
  })

  test('finds the street lamps of the world at lantern height', () => {
    const lamps = findLampPositions(createKalmarWorld(() => null).group)
    const misplaced = lamps.filter((lamp) => {
      const height = lamp.length() - LAND_TOP_RADIUS
      return height < LOWEST_GLASS_HEIGHT || height > HIGHEST_GLASS_HEIGHT
    })
    expect(lamps.length).toBeGreaterThan(Math.max(MINIMUM_LAMP_COUNT, LAMP_LIGHT_COUNT))
    expect(misplaced.length / lamps.length).toBeLessThan(0.1)
  })
})
