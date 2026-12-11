import { Box3, Vector3, type BufferGeometry } from 'three'
import { describe, expect, test } from 'vitest'
import { SEA_RADIUS } from '../src/kalmar/projection'
import { globeDirection, surfaceDistance } from '../src/kalmar/world/globe'
import { distanceOutsidePaths } from '../src/kalmar/world/pathRoutes'
import { terrainRadiusAt } from '../src/kalmar/world/terrain'
import { shoreAt } from '../src/kalmar/world/water'
import { isSolidWildFeature, wildFeatures, type WildFeature, type WildKind } from '../src/kalmar/world/wilds'
import { failureReport, localPoint, testWorld } from './support/worldFixture'
import { pavedPocketAt } from './support/surfaces'

const GROUND_CONTACT_TOLERANCE = 0.03
const MINIMUM_VISIBLE_HEIGHT = 0.04
const TRUNK_RADIUS = 0.3
const WATER_KINDS: WildKind[] = ['reeds']
const WATERLINE_KINDS: WildKind[] = ['shoreRock']
const SHORE_ROCK_RANGE = 0.4
const WILD_TRIANGLE_BUDGET = 90000

function placeName(direction: Vector3) {
  const { builtPockets } = testWorld()
  const nearest = builtPockets.reduce((best, built) =>
    surfaceDistance(direction, globeDirection(built.pocket)) < surfaceDistance(direction, globeDirection(best.pocket)) ? built : best,
  )
  return `${nearest.id} ${JSON.stringify(localPoint(nearest.pocket, direction))}`
}

function describeFeature(feature: WildFeature) {
  return `${feature.kind} near ${placeName(feature.direction)}`
}

function heightsAboveTerrain(geometry: BufferGeometry) {
  const positions = geometry.getAttribute('position')
  const vertex = new Vector3()
  return Array.from({ length: positions.count }, (_, index) => {
    vertex.fromBufferAttribute(positions, index)
    return vertex.length() - terrainRadiusAt(vertex.clone().normalize())
  })
}

function floatingFailures() {
  return wildFeatures().flatMap((feature) => {
    const heights = feature.geometries.flatMap(heightsAboveTerrain)
    const lowest = Math.min(...heights)
    const highest = Math.max(...heights)
    if (lowest > GROUND_CONTACT_TOLERANCE) return [`${describeFeature(feature)} floats ${lowest.toFixed(2)} above the ground`]
    if (highest < MINIMUM_VISIBLE_HEIGHT) return [`${describeFeature(feature)} is buried in the ground`]
    return []
  })
}

function pocketFailures() {
  const { builtPockets } = testWorld()
  return wildFeatures().flatMap((feature) => {
    const inside = builtPockets.find(
      (built) => surfaceDistance(feature.direction, globeDirection(built.pocket)) < built.pocket.kit.flatRadius + feature.reach * 0.5,
    )
    return inside ? [`${describeFeature(feature)} reaches into the ${inside.id} pocket`] : []
  })
}

function pathFailures() {
  return wildFeatures()
    .filter((feature) => distanceOutsidePaths(feature.direction) < feature.reach)
    .map((feature) => `${describeFeature(feature)} sits on or beside a world path`)
}

function pavementFailures() {
  return wildFeatures().flatMap((feature) => {
    const paved = pavedPocketAt(feature.direction)
    return paved ? [`${describeFeature(feature)} grows on pavement in ${paved.id}`] : []
  })
}

function waterFailures() {
  return wildFeatures().flatMap((feature) => {
    const shore = shoreAt(feature.direction)
    if (WATER_KINDS.includes(feature.kind))
      return shore?.isWater && terrainRadiusAt(feature.direction) < SEA_RADIUS ? [] : [`${describeFeature(feature)} is not standing in shallow water`]
    if (WATERLINE_KINDS.includes(feature.kind))
      return shore && shore.shoreDistance < SHORE_ROCK_RANGE ? [] : [`${describeFeature(feature)} is away from the waterline`]
    return shore?.isWater ? [`${describeFeature(feature)} stands in the water`] : []
  })
}

function treeBases() {
  return testWorld().meadowTrees.map((tree) =>
    new Box3()
      .setFromBufferAttribute(tree.trunk.getAttribute('position') as never)
      .getCenter(new Vector3())
      .normalize(),
  )
}

function trunkFailures() {
  const trunks = treeBases()
  return wildFeatures()
    .filter(isSolidWildFeature)
    .filter((feature) => trunks.some((trunk) => surfaceDistance(feature.direction, trunk) < feature.reach + TRUNK_RADIUS))
    .map((feature) => `${describeFeature(feature)} grows into a meadow tree`)
}

function wildTriangles() {
  return wildFeatures().reduce(
    (total, feature) => total + feature.geometries.reduce((sum, geometry) => sum + geometry.getAttribute('position').count / 3, 0),
    0,
  )
}

describe('wild nature between the pockets', () => {
  test('rests on the ground instead of floating or vanishing', () => {
    expect(failureReport('Floating nature', floatingFailures())).toBe('')
  })
  test('stays out of the pockets', () => {
    expect(failureReport('Nature in pockets', pocketFailures())).toBe('')
  })
  test('keeps off world paths and pavement', () => {
    expect(failureReport('Nature on paths', [...pathFailures(), ...pavementFailures()])).toBe('')
  })
  test('reeds stand in shallow water, shore rocks at the waterline, everything else on dry land', () => {
    expect(failureReport('Nature in the wrong water', waterFailures())).toBe('')
  })
  test('rocks keep clear of meadow tree trunks', () => {
    expect(failureReport('Rocks in trees', trunkFailures())).toBe('')
  })
  test('stays within its triangle budget', () => {
    expect(wildTriangles()).toBeLessThan(WILD_TRIANGLE_BUDGET)
  })
})
