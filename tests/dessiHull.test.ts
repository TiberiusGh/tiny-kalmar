import { Color, Matrix4, Scene, Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { createCharacterController } from '../src/character/controller'
import { createDessiFerry } from '../src/gameplay/activities/dessi/dessiFerry'
import { DESSI_HULL_BOX } from '../src/gameplay/activities/dessi/dessiModel'
import { mainlandLanding } from '../src/gameplay/activities/dessi/dessiRoute'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import { withSurfaceMapping } from '../src/kalmar/surfaceMapping'
import { addDiscPad } from '../src/kalmar/world/decor'
import { placementMapping } from '../src/kalmar/world/globe'
import { pockets } from '../src/kalmar/world/layout'
import { emptyPocketParts } from '../src/kalmar/world/pocketKit'
import { createCollider } from '../src/physics/collider'
import type { Obstacle } from '../src/physics/orientedBoxObstacle'

const TICK_SECONDS = 1 / 60
const WALK_SECONDS = 6
const CAPSULE_RADIUS = 0.22
const CAPSULE_HEIGHT = 1.1
const PAD_RADIUS = 9

function groundUnderBoat() {
  const mapping = placementMapping(pockets.olandsbron)
  const parts = emptyPocketParts()
  withSurfaceMapping(mapping, () => addDiscPad(parts.structure, [4.6, 1], PAD_RADIUS, 0, new Color('#cccccc')))
  return createCollider([parts.structure.toCollisionGeometry()])
}

function mooredFerry() {
  const scene = new Scene()
  const obstacles: Obstacle[] = []
  const ferry = createDessiFerry({ scene, teleport: () => {}, addObstacle: (obstacle) => obstacles.push(obstacle), announce: () => {} })
  ferry.update({ deltaSeconds: 0, character: undefined as never })
  return { vesselMatrix: scene.children[0].matrixWorld, obstacles }
}

function insideHullFootprint(position: Vector3, vesselMatrix: Matrix4) {
  const local = position.clone().applyMatrix4(vesselMatrix.clone().invert())
  return Math.abs(local.x) < DESSI_HULL_BOX.halfAlong && Math.abs(local.z) < DESSI_HULL_BOX.halfAcross
}

describe('the moored Dessi', () => {
  test('cannot be walked through from the quay', () => {
    const { vesselMatrix, obstacles } = mooredFerry()
    const boatCentre = new Vector3()
      .setFromMatrixPosition(vesselMatrix)
      .normalize()
      .multiplyScalar(LAND_TOP_RADIUS + 0.1)
    const controller = createCharacterController({
      collider: groundUnderBoat(),
      spawnPosition: mainlandLanding.position,
      capsuleRadius: CAPSULE_RADIUS,
      capsuleHeight: CAPSULE_HEIGHT,
      waterSurfaceRadius: 0,
    })
    obstacles.forEach(controller.addObstacle)
    let ticksInsideHull = 0
    for (let tick = 0; tick < WALK_SECONDS / TICK_SECONDS; tick++) {
      const towardsBoat = boatCentre.clone().sub(controller.state.position)
      const position = controller.update(TICK_SECONDS, { right: 0, forward: 1, sprint: false, jumpRequested: false }, towardsBoat).position
      if (insideHullFootprint(position, vesselMatrix)) ticksInsideHull += 1
    }
    expect(ticksInsideHull).toBe(0)
    expect(controller.state.position.distanceTo(boatCentre)).toBeGreaterThan(DESSI_HULL_BOX.halfAcross)
  })
})
