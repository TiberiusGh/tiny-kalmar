import { describe, expect, test } from 'vitest'
import { whyNotGreenGround } from '../src/kalmar/world/groundCover'
import { greenGrassRoots } from '../src/kalmar/world/world'
import { failureReport, localPoint, testWorld } from './support/worldFixture'
import { nearbyPockets } from './support/surfaces'

function placeName(direction: Parameters<typeof nearbyPockets>[0]) {
  const nearby = nearbyPockets(direction)[0]
  return nearby ? `${nearby.id} ${JSON.stringify(localPoint(nearby.pocket, direction))}` : 'the meadows'
}

describe('grass', () => {
  test('the drawn grass grows only on green ground', () => {
    const { builtPockets } = testWorld()
    const failures = greenGrassRoots(builtPockets).flatMap((root) => {
      const direction = root.position.clone().normalize()
      const problem = whyNotGreenGround(direction, builtPockets)
      return problem ? [`grass near ${placeName(direction)} grows ${problem}`] : []
    })
    expect(failureReport('Grass on the wrong ground', failures)).toBe('')
  }, 120000)
})
