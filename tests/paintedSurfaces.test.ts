import type { BufferGeometry, Mesh, MeshToonMaterial } from 'three'
import { describe, expect, test } from 'vitest'
import { pavingHeightStrength } from '../src/render/toonMaterial'
import { createKalmarWorld } from '../src/kalmar/world/world'
import { failureReport, pocketsUnderTest, type BuiltPocket } from './support/worldFixture'

const VEHICLE_KINDS = ['car', 'bus', 'ambulance', 'train']
const POSITION_PRECISION = 1000

function positionKey(x: number, y: number, z: number) {
  return [x, y, z].map((value) => Math.round(Math.fround(value) * POSITION_PRECISION)).join(',')
}

function vertexKeys(geometry: BufferGeometry) {
  const positions = geometry.getAttribute('position')
  const keys = new Set<string>()
  for (let index = 0; index < positions.count; index++) keys.add(positionKey(positions.getX(index), positions.getY(index), positions.getZ(index)))
  return keys
}

function vehiclesOutsidePaintedSoup(built: BuiltPocket) {
  const painted = built.parts.painted.isEmpty() ? new Set<string>() : vertexKeys(built.parts.painted.toGeometry())
  return built.parts.entities
    .filter((entity) => VEHICLE_KINDS.includes(entity.kind))
    .filter((entity) => {
      for (let index = 0; index < entity.positions.length; index += 3) {
        if (!painted.has(positionKey(entity.positions[index], entity.positions[index + 1], entity.positions[index + 2]))) return true
      }
      return false
    })
    .map((entity) => `${built.id} ${entity.kind} is built into the paved structure mesh`)
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))('painted surfaces in %s', (_, built) => {
  test('vehicles live in the painted soup', () => {
    expect(failureReport('Vehicles in the paved mesh', vehiclesOutsidePaintedSoup(built))).toBe('')
  })
})

describe('cobble paving height', () => {
  test('paves platforms and plazas at ground level', () => {
    for (const height of [0, 0.05, 0.1, 0.3]) expect(pavingHeightStrength(height)).toBe(1)
  })

  test('leaves roofs and canopies unpaved', () => {
    for (const height of [1.2, 1.8, 2.12, 3.5]) expect(pavingHeightStrength(height)).toBe(0)
  })
})

describe('painted meshes', () => {
  test('are rendered without the cobble paving variation', () => {
    const world = createKalmarWorld(() => null)
    const paintedMeshes = world.group.children.filter((child): child is Mesh => child.name.endsWith('-painted'))
    expect(paintedMeshes.length).toBeGreaterThan(0)
    for (const mesh of paintedMeshes) expect((mesh.material as MeshToonMaterial).customProgramCacheKey()).not.toContain('pocket')
  })
})
