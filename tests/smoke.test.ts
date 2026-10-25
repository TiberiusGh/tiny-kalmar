import { test, expect } from 'vitest'
import { createKalmarPlanet } from '../src/kalmar/kalmarPlanet'
import { createKalmarWorld } from '../src/kalmar/world/world'

const WORLD_BUILD_TIMEOUT_MS = 30000

test('world builds headless', () => {
  const started = performance.now()
  const planet = createKalmarPlanet()
  const world = createKalmarWorld(() => null)
  console.log('build ms', Math.round(performance.now() - started), world.collisionGeometries.length)
  expect(planet.radius).toBeGreaterThan(0)
}, WORLD_BUILD_TIMEOUT_MS)
