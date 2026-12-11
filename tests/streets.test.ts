import { Box3, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { describe, expect, test } from 'vitest'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import { meshComponents, type MeshComponent } from './support/components'
import { failureReport, localPoint, pocketsUnderTest, type BuiltPocket } from './support/worldFixture'

const INSIDE_LANE_DISTANCE = 0.55
const PLAZA_DISTANCE = 1.8
const SMALL_PROP_SIZE = 1.6
const MINIMUM_PROP_SIZE = 0.25
const CLUSTER_GAP = 0.05
const PROBE_HEIGHT = 0.4
const PROBE_BEARINGS = 8

function isPavingColor(color: Color) {
  const brightest = Math.max(color.r, color.g, color.b)
  const darkest = Math.min(color.r, color.g, color.b)
  const luma = 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b
  return brightest - darkest < 0.3 && luma > 0.35 && luma < 0.85
}

function pavingGeometry(details: BufferGeometry) {
  const positions = details.getAttribute('position')
  const colors = details.getAttribute('color')
  const kept: number[] = []
  const corners = [new Vector3(), new Vector3(), new Vector3()]
  for (let start = 0; start < positions.count; start += 3) {
    corners.forEach((corner, index) => corner.fromBufferAttribute(positions, start + index))
    const normal = corners[1].clone().sub(corners[0]).cross(corners[2].clone().sub(corners[0])).normalize()
    const upness = Math.abs(normal.dot(corners[0].clone().normalize()))
    if (upness < 0.9 || !isPavingColor(new Color().fromBufferAttribute(colors, start))) continue
    corners.forEach((corner) => kept.push(corner.x, corner.y, corner.z))
  }
  return new BufferGeometry().setAttribute('position', new Float32BufferAttribute(kept, 3))
}

function createPavingProbe(built: BuiltPocket) {
  if (!built.details) return () => false
  const paving = pavingGeometry(built.details)
  if (paving.getAttribute('position').count === 0) return () => false
  const bvh = new MeshBVH(paving)
  return (direction: Vector3) =>
    bvh.raycastFirst(new Ray(direction.clone().multiplyScalar(LAND_TOP_RADIUS + PROBE_HEIGHT), direction.clone().negate()), DoubleSide) !== null
}

function offsetDirection(centre: Vector3, bearing: number, distance: number) {
  const helper = Math.abs(centre.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)
  const east = new Vector3().crossVectors(helper, centre).normalize()
  const north = new Vector3().crossVectors(centre, east)
  const tangent = east.multiplyScalar(Math.cos(bearing)).addScaledVector(north, Math.sin(bearing))
  return centre
    .clone()
    .addScaledVector(tangent, distance / LAND_TOP_RADIUS)
    .normalize()
}

function bearings() {
  return Array.from({ length: PROBE_BEARINGS }, (_, index) => (index / PROBE_BEARINGS) * Math.PI * 2)
}

function blocksALane(isPaving: (direction: Vector3) => boolean, centre: Vector3) {
  if (!isPaving(centre)) return false
  const surroundedNearby = bearings().every((bearing) => isPaving(offsetDirection(centre, bearing, INSIDE_LANE_DISTANCE)))
  if (!surroundedNearby) return false
  const isOpenPlaza = bearings().every((bearing) => isPaving(offsetDirection(centre, bearing, PLAZA_DISTANCE)))
  return !isOpenPlaza
}

function clusters(components: MeshComponent[]) {
  const groups: Box3[] = []
  for (const component of components) {
    const bounds = component.bounds.clone()
    const touching = groups.filter((group) => group.clone().expandByScalar(CLUSTER_GAP).intersectsBox(bounds))
    touching.forEach((group) => bounds.union(group))
    groups.splice(0, groups.length, ...groups.filter((group) => !touching.includes(group)), bounds)
  }
  return groups
}

function freeStandingProps(built: BuiltPocket) {
  if (!built.structure) return []
  return clusters(meshComponents(built.structure))
    .filter((group) => {
      const size = group.getSize(new Vector3()).length()
      return size > MINIMUM_PROP_SIZE && size < SMALL_PROP_SIZE
    })
    .map((group) => ({ kind: 'free-standing prop', centre: group.getCenter(new Vector3()).normalize() }))
}

function obstacleCentres(built: BuiltPocket) {
  const trees = built.trees.map((tree) => ({ kind: 'tree', centre: new Vector3().fromBufferAttribute(tree.trunk.getAttribute('position'), 0).normalize() }))
  return [...trees, ...freeStandingProps(built)]
}

function laneBlockFailures(built: BuiltPocket) {
  const isPaving = createPavingProbe(built)
  return obstacleCentres(built)
    .filter(({ centre }) => blocksALane(isPaving, centre))
    .map(({ kind, centre }) => `${built.id} ${JSON.stringify(localPoint(built.pocket, centre))} ${kind} stands in the middle of a lane`)
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))('streets of %s', (_, built) => {
  test('no trees or props in the middle of lanes', () => {
    expect(failureReport('Lane blockers', laneBlockFailures(built))).toBe('')
  })
})
