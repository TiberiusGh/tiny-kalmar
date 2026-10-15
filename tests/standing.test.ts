import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { buildWalkGraph } from '../src/gameplay/walkGraph'
import { pockets, type Pocket } from '../src/kalmar/world/layout'
import { pathRoutes } from '../src/kalmar/world/pathRoutes'
import { standingPositionOn } from '../src/kalmar/world/standing'
import { failureReport, localPoint, testWorld } from './support/worldFixture'

const HEADROOM = 0.9
const SAMPLE_STRIDE = 2

function nearestPocketLabel(direction: Vector3) {
  const { builtPockets } = testWorld()
  const nearest = builtPockets.reduce((best, built) => (built.pocket.kit.flatRadius > 0 && localPoint(built.pocket, direction).reduce((sum, value) => sum + value * value, 0) < localPoint(best.pocket, direction).reduce((sum, value) => sum + value * value, 0) ? built : best))
  return `${nearest.id} ${JSON.stringify(localPoint(nearest.pocket, direction))}`
}

describe('people walking the town', () => {
  test('always stand on top of decks and floors, never underneath them', () => {
    const { collider, planet } = testWorld()
    const graph = buildWalkGraph(pathRoutes, Object.values<Pocket>(pockets))
    const failures = new Set<string>()
    for (const route of graph.routes) {
      route.directions.forEach((direction, index) => {
        if (index % SAMPLE_STRIDE !== 0) return
        const standing = standingPositionOn(collider, planet.surfacePosition, direction)
        const up = standing.clone().normalize()
        const ceiling = collider.raycastFirst(standing.clone().addScaledVector(up, 0.05), up, HEADROOM)
        if (ceiling) failures.add(`someone at ${nearestPocketLabel(direction)} walks with structure ${ceiling.distance.toFixed(2)} above their feet`)
      })
    }
    expect(failureReport('People walking underneath structures', [...failures])).toBe('')
  })
})
