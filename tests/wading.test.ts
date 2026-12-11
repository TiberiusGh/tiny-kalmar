import { describe, expect, test } from 'vitest'
import { createCharacterController } from '../src/character/controller'
import { placementMapping } from '../src/kalmar/world/globe'
import { pockets } from '../src/kalmar/world/layout'
import type { UnitPoint } from '../src/kalmar/sphericalGeometry'
import { testWorld } from './support/worldFixture'

const TICK_SECONDS = 1 / 60
const WADING_SECONDS = 6
const SPAWN_LIFT = 0.3
const MOAT_START: UnitPoint = [0, -6]
const VISIBLE_HOP_RISE = 0.08

function wadeInMoat(to: UnitPoint) {
  const { collider, planet } = testWorld()
  const mapping = placementMapping(pockets.slottet)
  const start = mapping.directionAt(MOAT_START)
  const target = mapping.directionAt(to)
  const controller = createCharacterController({
    collider,
    spawnPosition: planet.surfacePosition(start).addScaledVector(start, SPAWN_LIFT),
    capsuleRadius: 0.22,
    capsuleHeight: 1.1,
    waterSurfaceRadius: planet.waterRadius,
  })
  const isInWater = (radius: number) => radius < planet.waterRadius
  let wastedHops = 0
  let hopStartedInWater = false
  let launchRadius = 0
  let peakRadius = 0
  let wasInAir = true
  let hasLeftWater = false
  for (let tick = 0; tick < WADING_SECONDS / TICK_SECONDS; tick++) {
    const position = controller.state.position.clone()
    const towardTarget = target.clone().multiplyScalar(position.length()).sub(position)
    const state = controller.update(TICK_SECONDS, { right: 0, forward: 1, sprint: false, jumpRequested: false }, towardTarget)
    const radius = state.position.length()
    if (state.inAir && !wasInAir) {
      hopStartedInWater = isInWater(radius)
      launchRadius = radius
      peakRadius = radius
    }
    peakRadius = Math.max(peakRadius, radius)
    const roseVisibly = peakRadius - launchRadius > VISIBLE_HOP_RISE
    if (!state.inAir && wasInAir && hopStartedInWater && roseVisibly && isInWater(radius)) wastedHops += 1
    if (!state.inAir && !isInWater(radius)) hasLeftWater = true
    wasInAir = state.inAir
  }
  return { wastedHops, hasLeftWater }
}

describe('wading', () => {
  test('walking through the castle moat never hops back into the water', () => {
    for (const target of [
      [-3, -7],
      [3, -6.5],
      [0, -10],
      [4, -9],
    ] as UnitPoint[]) {
      expect(wadeInMoat(target).wastedHops, `wading towards ${target}`).toBe(0)
    }
  })

  test('pushing against the moat bank still climbs out of the water', () => {
    expect(wadeInMoat([0, -14]).hasLeftWater).toBe(true)
    expect(wadeInMoat([0, 2]).hasLeftWater).toBe(true)
  })
})
