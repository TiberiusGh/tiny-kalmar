import { Box3, BufferGeometry, DoubleSide, Float32BufferAttribute, Matrix4, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { describe, expect, test } from 'vitest'
import type { SceneEntity } from '../src/kalmar/world/sceneEntities'
import { failureReport, localPoint, pocketsUnderTest, testWorld, type BuiltPocket } from './support/worldFixture'

const BURIED_DEPTH = 0.08
const MINIMUM_INSIDE_VOTES = 3
const SAMPLE_EDGE_STEP = 0.25
const HOST_KINDS = ['building', 'castle', 'wall', 'bridge', 'monument', 'ride', 'tunnel', 'fence', 'hedge']
const PROP_TOUCH_SHARE = 0.95
const VEHICLE_KINDS = ['car', 'bus', 'ambulance', 'train']
const FACADE_CLEARANCE = 0.12
const JOINED_KINDS = [
  ['wall', 'wall'],
  ['castle', 'wall'],
  ['hedge', 'hedge'],
  ['fence', 'fence'],
  ['tunnel', 'ride'],
]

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

let measuredWorld: { built: BuiltPocket; measured: MeasuredEntity }[] | null = null

function allMeasuredEntities() {
  measuredWorld ??= testWorld().builtPockets.flatMap((built) => built.parts.entities.map((entity) => ({ built, measured: measured(entity) })))
  return measuredWorld
}

function where(built: BuiltPocket, entity: MeasuredEntity) {
  return JSON.stringify(localPoint(built.pocket, entity.bounds.getCenter(new Vector3())))
}

function buriedEntityFailures(built: BuiltPocket) {
  const everything = allMeasuredEntities()
  const guests = everything.filter((candidate) => candidate.built === built).map((candidate) => candidate.measured)
  return guests.flatMap((guest) =>
    everything
      .filter(({ measured: host }) => host !== guest && !isJoinedByDesign(host.entity.kind, guest.entity.kind) && host.bounds.intersectsBox(guest.bounds))
      .flatMap(({ built: hostPocket, measured: host }) => {
        const buried = guest.samples.find((sample) => isBuriedIn(host, sample))
        if (!buried) return []
        return [`${built.id} ${guest.entity.kind}@${where(built, guest)} is partly inside ${hostPocket.id} ${host.entity.kind}@${where(hostPocket, host)}`]
      }),
  )
}

function shrunkAboutCentre(positions: number[], centre: Vector3) {
  const shrunk: number[] = []
  for (let index = 0; index < positions.length; index += 3) {
    const point = new Vector3(positions[index], positions[index + 1], positions[index + 2]).sub(centre).multiplyScalar(PROP_TOUCH_SHARE).add(centre)
    shrunk.push(point.x, point.y, point.z)
  }
  return shrunk
}

function propCutFailures(built: BuiltPocket) {
  const hosts = allMeasuredEntities().filter(({ measured: host }) => HOST_KINDS.includes(host.entity.kind))
  const identity = new Matrix4()
  return allMeasuredEntities()
    .filter((candidate) => candidate.built === built && !HOST_KINDS.includes(candidate.measured.entity.kind))
    .flatMap(({ measured: prop }) => {
      const geometry = new BufferGeometry()
      geometry.setAttribute('position', new Float32BufferAttribute(shrunkAboutCentre(prop.entity.positions, prop.bounds.getCenter(new Vector3())), 3))
      const cut = hosts.find(({ measured: host }) => host.bounds.intersectsBox(prop.bounds) && host.bvh.intersectsGeometry(geometry, identity))
      return cut
        ? [`${built.id} ${prop.entity.kind}@${where(built, prop)} cuts into ${cut.built.id} ${cut.measured.entity.kind}@${where(cut.built, cut.measured)}`]
        : []
    })
}

function vehicleFacadeFailures(built: BuiltPocket) {
  const hosts = allMeasuredEntities().filter(({ measured: host }) => HOST_KINDS.includes(host.entity.kind))
  return allMeasuredEntities()
    .filter((candidate) => candidate.built === built && VEHICLE_KINDS.includes(candidate.measured.entity.kind))
    .flatMap(({ measured: vehicle }) => {
      const nearHost = hosts.find(
        ({ measured: host }) =>
          host.bounds.clone().expandByScalar(FACADE_CLEARANCE).intersectsBox(vehicle.bounds) &&
          vehicle.samples.some((sample) => host.bvh.closestPointToPoint(sample)!.distance < FACADE_CLEARANCE),
      )
      return nearHost
        ? [
            `${built.id} ${vehicle.entity.kind}@${where(built, vehicle)} is within ${FACADE_CLEARANCE} of ${nearHost.built.id} ${nearHost.measured.entity.kind}@${where(nearHost.built, nearHost.measured)}, so it touches the facade windows or trim`,
          ]
        : []
    })
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))('entities in %s', (_, built) => {
  test('are not buried in one another', () => {
    expect(failureReport('Entities inside entities', buriedEntityFailures(built))).toBe('')
  })

  test('props do not cut into buildings or walls', () => {
    expect(failureReport('Props cutting into buildings', propCutFailures(built))).toBe('')
  })

  test('vehicles keep clear of building facades', () => {
    expect(failureReport('Vehicles touching facades', vehicleFacadeFailures(built))).toBe('')
  })
})
