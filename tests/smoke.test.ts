import { test, expect } from 'vitest'
import { createKalmarPlanet } from '../src/kalmar/kalmarPlanet'
import { createKalmarWorld } from '../src/kalmar/world/world'

test('world builds headless', () => {
  const started = performance.now()
  const planet = createKalmarPlanet()
  const world = createKalmarWorld()
  console.log('build ms', Math.round(performance.now() - started), world.collisionGeometries.length)
  expect(planet.radius).toBeGreaterThan(0)
})
