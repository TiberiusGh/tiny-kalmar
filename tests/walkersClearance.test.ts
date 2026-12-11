import { BufferGeometry, Float32BufferAttribute, Object3D, Scene, Sphere, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { clearedWalkGraph, worldClearance } from './support/walkGraph'
import { describe, expect, test } from 'vitest'
import type { Avatar } from '../src/character/avatar'
import { npcDefinitions } from '../src/gameplay/content'
import { createNpcs } from '../src/gameplay/npcs'
import { walksAround } from '../src/gameplay/placement'
import { createTownsperson } from '../src/gameplay/townsperson'
import { pockets, type Pocket } from '../src/kalmar/world/layout'
import { pathRoutes } from '../src/kalmar/world/pathRoutes'
import { routeClearance, WALKER_BODY_HEIGHTS, WALKER_BODY_RADIUS } from '../src/gameplay/routeClearance'
import { surfaceDistance, globeDirection } from '../src/kalmar/world/globe'
import { failureReport, localPoint, testWorld } from './support/worldFixture'

interface EntityVolume {
  label: string
  bounds: Sphere
  bvh: MeshBVH
}

const WALKABLE_KINDS = ['bridge']
const TICK_SECONDS = 1 / 30
const CHECK_INTERVAL_TICKS = 10
const NPC_STROLL_SECONDS = 60
const TOWNSFOLK_COUNT = 8
const TOWNSFOLK_WALK_SECONDS = 240

function entityVolumes(): EntityVolume[] {
  return testWorld().builtPockets.flatMap((built) =>
    built.parts.entities
      .filter((entity) => !WALKABLE_KINDS.includes(entity.kind))
      .map((entity) => {
        const geometry = new BufferGeometry()
        geometry.setAttribute('position', new Float32BufferAttribute(entity.positions, 3))
        geometry.computeBoundingSphere()
        return { label: `${entity.kind} in ${built.id}`, bounds: geometry.boundingSphere!.clone(), bvh: new MeshBVH(geometry) }
      }),
  )
}

function bodySamples(feet: Vector3) {
  const up = feet.clone().normalize()
  return WALKER_BODY_HEIGHTS.map((height) => feet.clone().addScaledVector(up, height))
}

function entitiesTouched(feet: Vector3, volumes: EntityVolume[]) {
  return bodySamples(feet).flatMap((sample) =>
    volumes
      .filter(({ bounds, bvh }) => bounds.distanceToPoint(sample) < WALKER_BODY_RADIUS && bvh.closestPointToPoint(sample)!.distance < WALKER_BODY_RADIUS)
      .map(({ label }) => label),
  )
}

function stubAvatar(avatarObjects: Object3D[]) {
  const object = new Object3D()
  avatarObjects.push(object)
  return { object, update: () => {} } as unknown as Avatar
}

function nearestPocketLabel(direction: Vector3) {
  const nearest = Object.entries(pockets).reduce((best, entry) =>
    surfaceDistance(direction, globeDirection(entry[1])) < surfaceDistance(direction, globeDirection(best[1])) ? entry : best,
  )
  return `${nearest[0]} ${JSON.stringify(localPoint(nearest[1], direction))}`
}

describe('everyone who walks around', () => {
  const volumes = entityVolumes()

  test('every walk route has room for a body along its whole length', () => {
    const clearance = routeClearance(testWorld().collider, testWorld().planet.surfacePosition)
    const failures = new Set<string>()
    for (const route of clearedWalkGraph().routes) {
      route.directions.forEach((direction, index) => {
        if (clearance.gapAt(direction, route.feetRadii[index]) < 0) failures.add(`no room for a body at ${nearestPocketLabel(direction)}`)
      })
    }
    expect(failureReport('cramped walk route spots', [...failures], 200)).toBe('')
  })

  test('quest NPCs never stroll through props, signs or buildings', () => {
    const { planet, builtPockets } = testWorld()
    const avatarObjects: Object3D[] = []
    const npcs = createNpcs({
      scene: new Scene(),
      planet,
      footprints: builtPockets.flatMap((built) => built.parts.footprints),
      createAvatar: () => stubAvatar(avatarObjects),
    })
    const failures = new Set<string>()
    npcs.forEach((npc, index) => {
      if (!walksAround(npc.definition)) return
      for (let tick = 0; tick < NPC_STROLL_SECONDS / TICK_SECONDS; tick++) {
        npc.update(TICK_SECONDS, undefined)
        if (tick % CHECK_INTERVAL_TICKS !== 0) continue
        entitiesTouched(avatarObjects[index].position, volumes).forEach((label) => failures.add(`${npc.definition.id} walks through a ${label}`))
      }
    })
    expect(npcDefinitions.some(walksAround)).toBe(true)
    expect(failureReport('NPCs walking through things', [...failures])).toBe('')
  })

  test('townsfolk never walk through props, signs or buildings', () => {
    const graph = clearedWalkGraph()
    const people = Array.from({ length: TOWNSFOLK_COUNT }, (_, index) =>
      createTownsperson({
        graph,
        seed: index + 1,
        startRouteIndex: (index * 7) % graph.routes.length,
        startFraction: (index * 0.37) % 1,
        floorNear: worldClearance().floorNear,
      }),
    )
    const failures = new Set<string>()
    for (let tick = 0; tick < TOWNSFOLK_WALK_SECONDS / TICK_SECONDS; tick++) {
      people.forEach((person, index) => {
        person.update(
          TICK_SECONDS,
          people.map((other) => other.direction),
        )
        if (tick % CHECK_INTERVAL_TICKS !== 0) return
        entitiesTouched(person.direction.clone().multiplyScalar(person.feetRadius()), volumes).forEach((label) =>
          failures.add(`townsperson ${index} walks through a ${label}`),
        )
      })
    }
    expect(failureReport('townsfolk walking through things', [...failures])).toBe('')
  })
})
