import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { globeDirection, surfaceDistance } from '../src/kalmar/world/globe'
import { pathRoutes } from '../src/kalmar/world/pathRoutes'
import { alvarGeometries } from '../src/kalmar/world/meadow'
import { shoreAt } from '../src/kalmar/world/water'
import { failureReport, localPoint, testWorld, type BuiltPocket } from './support/worldFixture'

const MINIMUM_POCKET_GAP = 0.5
const MAXIMUM_NEIGHBOUR_GAP = 5
const MAXIMUM_EMPTY_DISTANCE = 5
const SURFACE_SAMPLE_COUNT = 5000
const CONTENT_SAMPLE_STRIDE = 12

function contentDirections(built: BuiltPocket) {
  const directions: Vector3[] = []
  const positions = built.structure?.getAttribute('position')
  if (positions)
    for (let index = 0; index < positions.count; index += CONTENT_SAMPLE_STRIDE)
      directions.push(new Vector3().fromBufferAttribute(positions, index).normalize())
  for (const tree of built.trees) directions.push(new Vector3().fromBufferAttribute(tree.trunk.getAttribute('position'), 0).normalize())
  return directions
}

function pocketExtents() {
  return testWorld().builtPockets.map((built) => {
    const centre = globeDirection(built.pocket)
    const directions = contentDirections(built)
    const extent = built.pocket.kit.flatRadius
    return { built, centre, extent, directions }
  })
}

function fibonacciSphere(count: number) {
  const golden = Math.PI * (3 - Math.sqrt(5))
  return Array.from({ length: count }, (_, index) => {
    const height = 1 - (index / (count - 1)) * 2
    const ring = Math.sqrt(1 - height * height)
    return new Vector3(Math.cos(golden * index) * ring, height, Math.sin(golden * index) * ring)
  })
}

const OVERLAPPING_BY_DESIGN = new Set(['olandsbron', 'kalmarsund', 'badet'])

function gapFailures() {
  const extents = pocketExtents().filter((pocket) => !OVERLAPPING_BY_DESIGN.has(pocket.built.id))
  return extents.flatMap((pocket) => {
    const gaps = extents
      .filter((other) => other !== pocket)
      .map((other) => ({ other, gap: surfaceDistance(pocket.centre, other.centre) - pocket.extent - other.extent }))
    const nearest = gaps.reduce((best, entry) => (entry.gap < best.gap ? entry : best))
    const failures: string[] = []
    for (const { other, gap } of gaps) {
      if (gap < MINIMUM_POCKET_GAP && pocket.built.id < other.built.id)
        failures.push(
          `${pocket.built.id} and ${other.built.id} overlap or touch (gap ${gap.toFixed(1)}, extents ${pocket.extent.toFixed(1)} / ${other.extent.toFixed(1)})`,
        )
    }
    if (nearest.gap > MAXIMUM_NEIGHBOUR_GAP)
      failures.push(`${pocket.built.id} is isolated: nearest pocket ${nearest.other.built.id} is ${nearest.gap.toFixed(1)} units away`)
    return failures
  })
}

const SHORE_IS_CONTENT_WITHIN = 2.5

function isWaterOrShore(direction: Vector3) {
  const shore = shoreAt(direction)
  if (!shore) return false
  return shore.isWater || shore.shoreDistance < SHORE_IS_CONTENT_WITHIN
}

function emptyLandFailures() {
  const { meadowTrees } = testWorld()
  const content = [
    ...pocketExtents().flatMap((pocket) => pocket.directions),
    ...meadowTrees.map((tree) => new Vector3().fromBufferAttribute(tree.trunk.getAttribute('position'), 0).normalize()),
    ...pathRoutes.flatMap((route) => route.directions),
    ...alvarGeometries().map((plant) => new Vector3().fromBufferAttribute(plant.getAttribute('position'), 0).normalize()),
  ]
  const extents = pocketExtents()
  return fibonacciSphere(SURFACE_SAMPLE_COUNT)
    .filter((direction) => !isWaterOrShore(direction))
    .map((direction) => ({ direction, distance: Math.min(...content.map((point) => surfaceDistance(direction, point))) }))
    .filter((sample) => sample.distance > MAXIMUM_EMPTY_DISTANCE)
    .sort((first, second) => second.distance - first.distance)
    .map(({ direction, distance }) => {
      const nearest = extents.reduce((best, pocket) => (surfaceDistance(direction, pocket.centre) < surfaceDistance(direction, best.centre) ? pocket : best))
      return `empty land ${distance.toFixed(1)} units from anything, near ${nearest.built.id} ${JSON.stringify(localPoint(nearest.built.pocket, direction))}`
    })
}

describe('world layout', () => {
  test('pockets neither overlap nor drift far apart', () => {
    expect(failureReport('Pocket spacing', gapFailures())).toBe('')
  })
  test('no large empty stretches of land', () => {
    expect(failureReport('Empty land', emptyLandFailures(), 15)).toBe('')
  })
})
