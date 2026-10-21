import { describe, expect, test } from 'vitest'
import { pointInFrame } from '../src/kalmar/buildings/orientedFrame'
import { edgeCoverSpots } from '../src/kalmar/world/edgeCover'
import { isPaved, whyNotGreenGround } from '../src/kalmar/world/groundCover'
import { placementMapping } from '../src/kalmar/world/globe'
import { surfaceDirection, withSurfaceMapping } from '../src/kalmar/surfaceMapping'
import { testWorld } from './support/worldFixture'

describe('edge cover', () => {
  const { builtPockets } = testWorld()
  const spots = edgeCoverSpots(builtPockets)

  test('is placed in numbers along building and paving edges', () => {
    expect(spots.length).toBeGreaterThan(200)
  })

  test('never sits inside a building footprint', () => {
    const insideBuilding = spots.filter(({ ground, point }) =>
      ground.parts.solids.some((solid) => {
        if (solid.kind !== 'building') return false
        const [along, across] = pointInFrame(solid.frame, point)
        return Math.abs(along) < solid.frame.halfLength && Math.abs(across) < solid.frame.halfWidth
      }),
    )
    expect(insideBuilding).toEqual([])
  })

  test('only grows on green ground, never on paving, lanes, paths or water', () => {
    const wrongGround = spots.flatMap(({ ground, point }) => {
      const direction = withSurfaceMapping(placementMapping(ground.pocket), () => surfaceDirection(point))
      const problem = whyNotGreenGround(direction, builtPockets)
      return problem || isPaved(ground, direction) ? [`${JSON.stringify(point)} ${problem}`] : []
    })
    expect(wrongGround).toEqual([])
  })
})
