import { describe, expect, test } from 'vitest'
import type { BufferGeometry } from 'three'
import { alvarGeometries } from '../src/kalmar/world/meadow'
import { wildFeatures } from '../src/kalmar/world/wilds'
import { testWorld } from './support/worldFixture'

const WORLD_TRIANGLE_BUDGET = 850000
const POCKET_TRIANGLE_BUDGET = 65000

function triangleCount(geometry: BufferGeometry | null) {
  if (!geometry) return 0
  return (geometry.index ? geometry.index.count : geometry.getAttribute('position').count) / 3
}

function pocketTriangles() {
  return testWorld().builtPockets.map((built) => ({
    id: built.id,
    triangles:
      triangleCount(built.structure) +
      triangleCount(built.details) +
      built.trees.reduce((total, tree) => total + triangleCount(tree.trunk) + tree.crowns.reduce((sum, crown) => sum + triangleCount(crown), 0), 0),
  }))
}

describe('triangle budget', () => {
  test('each pocket stays within its budget', () => {
    const overBudget = pocketTriangles()
      .filter((pocket) => pocket.triangles > POCKET_TRIANGLE_BUDGET)
      .map((pocket) => `${pocket.id}: ${pocket.triangles}`)
    expect(overBudget).toEqual([])
  })
  test('the whole world stays within budget', () => {
    const { planet, meadowTrees } = testWorld()
    const meadow = meadowTrees.reduce((total, tree) => total + triangleCount(tree.trunk) + tree.crowns.reduce((sum, crown) => sum + triangleCount(crown), 0), 0)
    const nature = [...wildFeatures().flatMap((feature) => feature.geometries), ...alvarGeometries()].reduce(
      (sum, geometry) => sum + triangleCount(geometry),
      0,
    )
    const total = pocketTriangles().reduce((sum, pocket) => sum + pocket.triangles, 0) + meadow + nature + triangleCount(planet.collisionGeometry)
    console.log(`world triangles: ${total} (nature ${nature})`)
    expect(total).toBeLessThan(WORLD_TRIANGLE_BUDGET)
  })
})
