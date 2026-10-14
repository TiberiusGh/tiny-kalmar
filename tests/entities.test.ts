import { Box3, BufferGeometry, DoubleSide, Float32BufferAttribute, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { describe, expect, test } from 'vitest'
import type { SceneEntity } from '../src/kalmar/world/sceneEntities'
import { failureReport, localPoint, pocketsUnderTest, type BuiltPocket } from './support/worldFixture'

const BURIED_DEPTH = 0.08
const MINIMUM_INSIDE_VOTES = 2
const SAMPLE_EDGE_STEP = 0.25
const JOINED_KINDS = [['wall', 'wall'], ['castle', 'wall'], ['hedge', 'hedge'], ['fence', 'fence']]

interface MeasuredEntity {
  entity: SceneEntity
  bvh: MeshBVH
  bounds: Box3
  samples: Vector3[]
}

function geometryOf(entity: SceneEntity) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(entity.positions, 3))
  return geometry
}

function surfaceSamples(positions: number[]) {
  const samples: Vector3[] = []
  for (let index = 0; index < positions.length; index += 9) {
    const corners = [0, 3, 6].map((offset) => new Vector3(positions[index + offset], positions[index + offset + 1], positions[index + offset + 2]))
    samples.push(corners[0].clone().add(corners[1]).add(corners[2]).divideScalar(3))
    corners.forEach((corner, cornerIndex) => {
      const next = corners[(cornerIndex + 1) % 3]
      const steps = Math.max(1, Math.round(corner.distanceTo(next) / SAMPLE_EDGE_STEP))
      for (let step = 0; step < steps; step++) samples.push(corner.clone().lerp(next, step / steps))
    })
  }
  return samples
}

function measured(entity: SceneEntity): MeasuredEntity {
  const geometry = geometryOf(entity)
  geometry.computeBoundingBox()
  return { entity, bvh: new MeshBVH(geometry), bounds: geometry.boundingBox!, samples: surfaceSamples(entity.positions) }
}

function tangentAxes(up: Vector3) {
  const helper = Math.abs(up.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)
  const east = new Vector3().crossVectors(helper, up).normalize()
  return [up, east, new Vector3().crossVectors(up, east)]
}

function crossingCount(bvh: MeshBVH, origin: Vector3, direction: Vector3) {
  return bvh.raycast(new Ray(origin, direction), DoubleSide).length
}

function isBuriedIn(container: MeasuredEntity, point: Vector3) {
  if (!container.bounds.containsPoint(point)) return false
  if (container.bvh.closestPointToPoint(point)!.distance < BURIED_DEPTH) return false
  const insideVotes = tangentAxes(point.clone().normalize()).filter((direction) => crossingCount(container.bvh, point, direction) % 2 === 1).length
  return insideVotes >= MINIMUM_INSIDE_VOTES
}

function isJoinedByDesign(first: string, second: string) {
  return JOINED_KINDS.some(([a, b]) => (a === first && b === second) || (a === second && b === first))
}

function buriedEntityFailures(built: BuiltPocket) {
  const entities = built.parts.entities.map(measured)
  return entities.flatMap((guest) =>
    entities
      .filter((host) => host !== guest && !isJoinedByDesign(host.entity.kind, guest.entity.kind) && host.bounds.intersectsBox(guest.bounds))
      .flatMap((host) => {
        const buried = guest.samples.find((sample) => isBuriedIn(host, sample))
        if (!buried) return []
        const where = (entity: MeasuredEntity) => JSON.stringify(localPoint(built.pocket, entity.bounds.getCenter(new Vector3())))
        return [`${built.id} ${guest.entity.kind}@${where(guest)} is partly inside ${host.entity.kind}@${where(host)}`]
      }),
  )
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))('entities in %s', (_, built) => {
  test('are not buried in one another', () => {
    expect(failureReport('Entities inside entities', buriedEntityFailures(built))).toBe('')
  })
})
