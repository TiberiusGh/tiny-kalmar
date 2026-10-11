import { Color, Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { createCharacterController } from '../src/character/controller'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import { withSurfaceMapping } from '../src/kalmar/surfaceMapping'
import { addDiscPad, frameAt } from '../src/kalmar/world/decor'
import { placementMapping } from '../src/kalmar/world/globe'
import { emptyPocketParts } from '../src/kalmar/world/pocketKit'
import { addTerrace } from '../src/kalmar/world/terraces'
import { createCollider } from '../src/physics/collider'

const TERRACE_HEIGHT = 0.75
const TICK_SECONDS = 1 / 60
const WALK_SECONDS = 8
const placement = { latitude: 90, longitude: 0, rotationDegrees: 0 }

function staircaseWorld() {
  const mapping = placementMapping(placement)
  const parts = emptyPocketParts()
  withSurfaceMapping(mapping, () => {
    addDiscPad(parts.structure, [0, 0], 9, 0, new Color('#cccccc'))
    addTerrace(parts, { frame: frameAt([0, 0], 2, 2), height: TERRACE_HEIGHT, stairs: [{ side: 'alongEnd', offset: 0, width: 1.4 }] })
  })
  return { mapping, collider: createCollider([parts.structure.toCollisionGeometry()]) }
}

function heightAboveFloor(position: Vector3) {
  return position.length() - LAND_TOP_RADIUS
}

describe('a walking player', () => {
  test('climbs stairs with 0.25-high steps onto a terrace', () => {
    const { mapping, collider } = staircaseWorld()
    const start = mapping.directionAt([6, 0]).multiplyScalar(LAND_TOP_RADIUS + 0.3)
    const target = mapping.directionAt([0, 0]).multiplyScalar(LAND_TOP_RADIUS + TERRACE_HEIGHT)
    const controller = createCharacterController({ collider, spawnPosition: start, capsuleRadius: 0.22, capsuleHeight: 1.1, waterSurfaceRadius: 0 })
    let position = start.clone()
    for (let tick = 0; tick < WALK_SECONDS / TICK_SECONDS; tick++) {
      const towardTarget = target.clone().sub(position)
      if (towardTarget.length() < 0.4) break
      position = controller.update(TICK_SECONDS, { right: 0, forward: 1, sprint: false, jumpRequested: false }, towardTarget).position.clone()
    }
    expect(heightAboveFloor(position)).toBeGreaterThan(TERRACE_HEIGHT - 0.1)
  })
})
