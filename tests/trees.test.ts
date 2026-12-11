import { Box3, Matrix4, Sphere, Vector3, type BufferGeometry } from 'three'
import { describe, expect, test } from 'vitest'
import { globeDirection, surfaceDistance } from '../src/kalmar/world/globe'
import { distanceOutsidePaths } from '../src/kalmar/world/pathRoutes'
import { createCollider } from '../src/physics/collider'
import { failureReport, localPoint, testWorld } from './support/worldFixture'
import { pavedPocketAt } from './support/surfaces'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'

const CROWN_SOFT_EDGE_SHARE = 0.15
const TRUNK_SAMPLE_RADIUS = 0.06
const TRUNK_SAMPLE_COUNT = 4
const MINIMUM_TRUNK_SPACING = 0.45
const MEADOW_PATH_CLEARANCE = 0.4
const HEDGE_BASE_HEIGHT = 0.15

interface PlacedTree {
  owner: string
  base: Vector3
  trunk: BufferGeometry
  crowns: BufferGeometry[]
}

function treeBase(trunk: BufferGeometry) {
  const bounds = new Box3().setFromBufferAttribute(trunk.getAttribute('position') as never)
  const centre = bounds.getCenter(new Vector3())
  const up = centre.clone().normalize()
  const lowest = Math.min(...[bounds.min, bounds.max].map((corner) => corner.dot(up)))
  return up.multiplyScalar(lowest)
}

function allTrees(): PlacedTree[] {
  const { builtPockets, meadowTrees } = testWorld()
  const pocketTrees = builtPockets.flatMap((built) => built.trees.map((tree) => ({ owner: built.id, base: treeBase(tree.trunk), ...tree })))
  const meadow = meadowTrees.map((tree) => ({ owner: 'meadow', base: treeBase(tree.trunk), ...tree }))
  return [...pocketTrees, ...meadow]
}

function sceneryCollider() {
  const structures = testWorld().builtPockets.flatMap((built) => (built.structure ? [built.structure] : []))
  return createCollider(structures)
}

function describeTree(tree: PlacedTree) {
  const { builtPockets } = testWorld()
  const direction = tree.base.clone().normalize()
  const owner = builtPockets.find((built) => built.id === tree.owner)
  if (owner) return `${owner.id} tree@${JSON.stringify(localPoint(owner.pocket, direction))}`
  const nearest = builtPockets.reduce((best, built) =>
    surfaceDistance(direction, globeDirection(built.pocket)) < surfaceDistance(direction, globeDirection(best.pocket)) ? built : best,
  )
  return `meadow tree near ${nearest.id} ${JSON.stringify(localPoint(nearest.pocket, direction))}`
}

function shrunkCrown(crown: BufferGeometry) {
  crown.computeBoundingSphere()
  const centre = crown.boundingSphere!.center
  const scale = 1 - CROWN_SOFT_EDGE_SHARE
  const aboutCentre = new Matrix4()
    .makeTranslation(centre.x, centre.y, centre.z)
    .multiply(new Matrix4().makeScale(scale, scale, scale))
    .multiply(new Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z))
  return crown.clone().applyMatrix4(aboutCentre)
}

function crownFailures() {
  const collider = sceneryCollider()
  const identity = new Matrix4()
  return allTrees().flatMap((tree) => {
    const hitCrown = tree.crowns.map(shrunkCrown).find((crown) => collider.bvh.intersectsGeometry(crown, identity))
    if (!hitCrown) return []
    const contact = collider.bvh.closestPointToPoint(hitCrown.boundingSphere?.center ?? tree.base)!.point
    return [`${describeTree(tree)} has its crown inside scenery at ${describeOffset(tree, contact)}`]
  })
}

function trunkSamples(tree: PlacedTree) {
  const bounds = new Box3().setFromBufferAttribute(tree.trunk.getAttribute('position') as never)
  const up = tree.base.clone().normalize()
  const height = Math.max(...[bounds.min, bounds.max].map((corner) => corner.dot(up))) - tree.base.length()
  return Array.from({ length: TRUNK_SAMPLE_COUNT }, (_, index) => {
    const lift = TRUNK_SAMPLE_RADIUS * 2 + ((height - TRUNK_SAMPLE_RADIUS * 2) * index) / TRUNK_SAMPLE_COUNT
    return new Sphere(tree.base.clone().addScaledVector(up, lift), TRUNK_SAMPLE_RADIUS)
  })
}

function collidingSphereFailures(part: string, spheresOf: (tree: PlacedTree) => Sphere[]) {
  const collider = sceneryCollider()
  return allTrees().flatMap((tree) => {
    const hit = spheresOf(tree).find((sphere) => collider.bvh.intersectsSphere(sphere))
    if (!hit) return []
    const contact = collider.bvh.closestPointToPoint(hit.center)!.point
    return [`${describeTree(tree)} has its ${part} inside scenery at ${describeOffset(tree, contact)}`]
  })
}

function describeOffset(tree: PlacedTree, contact: Vector3) {
  const up = tree.base.clone().normalize()
  const height = contact.clone().sub(tree.base).dot(up)
  const sideways = contact.clone().sub(tree.base).addScaledVector(up, -height).length()
  const { builtPockets } = testWorld()
  const owner = builtPockets.find((built) => built.id === tree.owner)
  const where = owner ? ` ${JSON.stringify(localPoint(owner.pocket, contact))}` : ''
  return `${sideways.toFixed(2)} sideways, ${height.toFixed(2)} up${where}`
}

function spacingFailures() {
  const trees = allTrees()
  return trees.flatMap((tree, index) =>
    trees
      .slice(index + 1)
      .filter((other) => tree.base.distanceTo(other.base) < MINIMUM_TRUNK_SPACING)
      .map((other) => `${describeTree(tree)} grows into ${describeTree(other)} (${tree.base.distanceTo(other.base).toFixed(2)} apart)`),
  )
}

function meadowPathFailures() {
  return allTrees()
    .filter((tree) => tree.owner === 'meadow')
    .filter((tree) => distanceOutsidePaths(tree.base.clone().normalize()) < MEADOW_PATH_CLEARANCE)
    .map((tree) => `${describeTree(tree)} stands on or beside a world path`)
}

function pavementFailures() {
  return allTrees().flatMap((tree) => {
    const paved = pavedPocketAt(tree.base.clone().normalize())
    return paved ? [`${describeTree(tree)} grows out of pavement, rails or a lane in ${paved.id}`] : []
  })
}

function hedgePavementFailures() {
  return testWorld().builtPockets.flatMap((built) =>
    built.parts.entities
      .filter((entity) => entity.kind === 'hedge')
      .flatMap((hedge) => {
        for (let index = 0; index < hedge.positions.length; index += 3) {
          const vertex = new Vector3(hedge.positions[index], hedge.positions[index + 1], hedge.positions[index + 2])
          if (vertex.length() - LAND_TOP_RADIUS > HEDGE_BASE_HEIGHT) continue
          const paved = pavedPocketAt(vertex.clone().normalize())
          if (paved)
            return [
              `${built.id} hedge at ${JSON.stringify(localPoint(built.pocket, vertex.clone().normalize()))} grows on pavement, rails or a lane in ${paved.id}`,
            ]
        }
        return []
      }),
  )
}

describe('trees', () => {
  test('do not grow out of pavement, rails or lanes', () => {
    expect(failureReport('Trees on pavement', pavementFailures())).toBe('')
  })

  test('hedges do not grow on pavement, rails or lanes', () => {
    expect(failureReport('Hedges on pavement', hedgePavementFailures())).toBe('')
  })

  test('crowns stay out of buildings and other objects', () => {
    expect(failureReport('Crowns colliding', crownFailures())).toBe('')
  })

  test('trunks stay out of buildings and other objects', () => {
    expect(failureReport('Trunks colliding', collidingSphereFailures('trunk', trunkSamples))).toBe('')
  })

  test('do not grow into each other', () => {
    expect(failureReport('Trees too close', spacingFailures())).toBe('')
  })

  test('meadow trees keep off the world paths', () => {
    expect(failureReport('Meadow trees on paths', meadowPathFailures())).toBe('')
  })
})
