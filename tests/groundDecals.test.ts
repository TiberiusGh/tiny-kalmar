import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import { shoreAt } from '../src/kalmar/world/water'
import { createCollider, type Collider } from '../src/physics/collider'
import { failureReport, localPoint, pocketsUnderTest, type BuiltPocket } from './support/worldFixture'

const GROUND_DECAL_MAXIMUM_LIFT = 0.25
const GROUND_DECAL_MINIMUM_LIFT = -0.1
const SUPPORT_SEARCH_REACH = 0.6
const FLAT_GROUND_UPNESS = 0.8
const ATTACHED_DISTANCE = 0.15

function isSupportedByStructure(supports: Collider, vertex: Vector3, up: Vector3) {
  const isAboveOrBelow = supports.raycastFirst(vertex.clone().addScaledVector(up, SUPPORT_SEARCH_REACH), up.clone().negate(), SUPPORT_SEARCH_REACH * 2) !== null
  return isAboveOrBelow || supports.bvh.closestPointToPoint(vertex)!.distance < ATTACHED_DISTANCE
}

function unsupportedDecalCells(built: BuiltPocket) {
  if (!built.details) return []
  const supports = built.structure ? createCollider([built.structure]) : null
  const positions = built.details.getAttribute('position')
  const normals = built.details.getAttribute('normal')
  const cells = new Set<string>()
  for (let index = 0; index < positions.count; index++) {
    const vertex = new Vector3().fromBufferAttribute(positions, index)
    const lift = vertex.length() - LAND_TOP_RADIUS
    if (lift > GROUND_DECAL_MAXIMUM_LIFT || lift < GROUND_DECAL_MINIMUM_LIFT) continue
    const direction = vertex.clone().normalize()
    if (Math.abs(new Vector3().fromBufferAttribute(normals, index).dot(direction)) < FLAT_GROUND_UPNESS) continue
    if (!shoreAt(direction)?.isWater) continue
    if (supports && isSupportedByStructure(supports, vertex, direction)) continue
    cells.add(JSON.stringify(localPoint(built.pocket, direction).map((value) => Math.round(value * 2) / 2)))
  }
  return [...cells].map((cell) => `${built.id} ground decal hangs over water at ${cell}`)
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))('ground in %s', (_, built) => {
  test('pads, plazas and lanes do not hang over water', () => {
    expect(failureReport('Ground over water', unsupportedDecalCells(built))).toBe('')
  })
})
