import { Object3D, Scene, Vector3 } from 'three'
import type { Avatar } from '../src/character/avatar'
import { createNpcs } from '../src/gameplay/npcs'
import { describe, expect, test } from 'vitest'
import { npcDefinitions } from '../src/gameplay/content'
import { findPlacement, walksAround } from '../src/gameplay/placement'
import { surfaceDistance } from '../src/kalmar/world/globe'
import { BufferGeometry, Float32BufferAttribute } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import { placeDirection } from '../src/kalmar/world/places'
import { failureReport, testWorld } from './support/worldFixture'

const MAXIMUM_DISPLACEMENT = 1
const BODY_RADIUS = 0.25
const WALKABLE_KINDS = ['bridge']
const BODY_SAMPLE_HEIGHTS = [0.3, 0.7, 1.1, 1.5]
const TICK_SECONDS = 1 / 30
const STROLL_SECONDS = 60
const TURN_WINDOW_TICKS = 2 / TICK_SECONDS
const MAXIMUM_TURN_PER_WINDOW = 1.5

function placements() {
  const { planet, builtPockets } = testWorld()
  const footprints = builtPockets.flatMap((built) => built.parts.footprints)
  const claimedPositions: Vector3[] = []
  return npcDefinitions.map((definition) => ({ definition, placement: findPlacement({ definition, planet, footprints, claimedPositions }) }))
}

describe('quest NPCs', () => {
  test('stand where their place says, not pushed away', () => {
    const failures = placements().flatMap(({ definition, placement }) => {
      const desired = placeDirection(definition.location.place, definition.location.offset)
      const displacement = surfaceDistance(desired, placement.direction)
      if (displacement <= MAXIMUM_DISPLACEMENT) return []
      return [`${definition.id} at ${definition.location.place} pushed ${displacement.toFixed(1)} units away (spot blocked or in water)`]
    })
    expect(failureReport('Displaced NPCs', failures)).toBe('')
  })

  test('stand clear of props, signs and buildings', () => {
    const { builtPockets } = testWorld()
    const entities = builtPockets.flatMap((built) =>
      built.parts.entities.filter((entity) => !WALKABLE_KINDS.includes(entity.kind)).map((entity) => ({ built, entity, bvh: entityBvh(entity.positions) })),
    )
    const failures = placements().flatMap(({ definition, placement }) => {
      const standing = placement.walkLoop ? placement.walkLoop.waypoints : [placement.direction]
      return entities
        .filter(({ bvh }) => standing.some((direction) => bodySamples(direction).some((sample) => bvh.closestPointToPoint(sample)!.distance < BODY_RADIUS)))
        .map(({ built, entity }) => `${definition.id} stands in a ${entity.kind} in ${built.id}`)
    })
    expect(failureReport('NPCs inside props', [...new Set(failures)])).toBe('')
  })

  test('walking NPCs keep their whole loop', () => {
    const failures = placements().flatMap(({ definition, placement }) => {
      if (!walksAround(definition) || placement.walkLoop) return []
      return [`${definition.id} wanted to roam but no open loop was found near ${definition.location.place}`]
    })
    expect(failureReport('Lost walk loops', failures)).toBe('')
  })

  test('walking NPCs stroll without spinning', () => {
    const { planet, builtPockets } = testWorld()
    const avatarObjects: Object3D[] = []
    const npcs = createNpcs({
      scene: new Scene(),
      planet,
      footprints: builtPockets.flatMap((built) => built.parts.footprints),
      createAvatar: () => stubAvatar(avatarObjects),
    })
    const failures = npcs
      .filter((npc) => walksAround(npc.definition))
      .flatMap((npc) => {
        const avatarObject = avatarObjects[npcs.indexOf(npc)]
        const turns: number[] = []
        let previous = facingOf(avatarObject)
        for (let tick = 0; tick < STROLL_SECONDS / TICK_SECONDS; tick++) {
          npc.update(TICK_SECONDS, undefined)
          const current = facingOf(avatarObject)
          turns.push(previous.angleTo(current))
          previous = current
        }
        const worst = Math.max(...turns.map((_, start) => turns.slice(start, start + TURN_WINDOW_TICKS).reduce((sum, turn) => sum + turn, 0)))
        return worst > MAXIMUM_TURN_PER_WINDOW ? [`${npc.definition.id} turns ${worst.toFixed(2)} rad in 2 s`] : []
      })
    expect(failureReport('Spinning NPCs', failures)).toBe('')
  })
})

function stubAvatar(avatarObjects: Object3D[]) {
  const object = new Object3D()
  avatarObjects.push(object)
  return { object, update: () => {} } as unknown as Avatar
}

function facingOf(avatarObject: Object3D) {
  return new Vector3(0, 0, -1).applyQuaternion(avatarObject.quaternion)
}

function entityBvh(positions: number[]) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  return new MeshBVH(geometry)
}

function bodySamples(direction: Vector3) {
  return BODY_SAMPLE_HEIGHTS.map((height) =>
    direction
      .clone()
      .normalize()
      .multiplyScalar(LAND_TOP_RADIUS + height),
  )
}
