import { Box3, Matrix4, Sphere, Vector3, type BufferGeometry } from 'three'
import { describe, expect, test } from 'vitest'
import { globeDirection, surfaceDistance } from '../src/kalmar/world/globe'
import { distanceOutsidePaths } from '../src/kalmar/world/pathRoutes'
import { pointInFrame } from '../src/kalmar/buildings/orientedFrame'
import type { UnitPoint } from '../src/kalmar/sphericalGeometry'
import type { LaneRecord } from '../src/kalmar/world/laneRecords'
import type { PavedArea } from '../src/kalmar/world/pavedAreas'
import { placementAxes, unitsInFrame } from '../src/kalmar/world/globe'
import { createCollider } from '../src/physics/collider'
import { failureReport, localPoint, testWorld } from './support/worldFixture'

const CROWN_SOFT_EDGE_SHARE = 0.15
const TRUNK_SAMPLE_RADIUS = 0.06
const TRUNK_SAMPLE_COUNT = 4
const MINIMUM_TRUNK_SPACING = 0.45
const MEADOW_PATH_CLEARANCE = 0.4
const PAVEMENT_EDGE_MARGIN = 0.05
const POCKET_REACH_MARGIN = 2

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
  const aboutCentre = new Matrix4().makeTranslation(centre.x, centre.y, centre.z).multiply(new Matrix4().makeScale(scale, scale, scale)).multiply(new Matrix4().makeTranslation(-centre.x, -centre.y, -centre.z))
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

function isOnPavedArea(point: UnitPoint, area: PavedArea) {
  if (area.shape === 'disc') return Math.hypot(point[0] - area.centre[0], point[1] - area.centre[1]) < area.radius - PAVEMENT_EDGE_MARGIN
  const [along, across] = pointInFrame(area.frame, point)
  return Math.abs(along) < area.frame.halfLength - PAVEMENT_EDGE_MARGIN && Math.abs(across) < area.frame.halfWidth - PAVEMENT_EDGE_MARGIN
}

function distanceToSegment(point: UnitPoint, start: UnitPoint, end: UnitPoint) {
  const segment = [end[0] - start[0], end[1] - start[1]]
  const lengthSquared = segment[0] ** 2 + segment[1] ** 2
  const fraction = lengthSquared === 0 ? 0 : Math.min(1, Math.max(0, ((point[0] - start[0]) * segment[0] + (point[1] - start[1]) * segment[1]) / lengthSquared))
  return Math.hypot(point[0] - start[0] - segment[0] * fraction, point[1] - start[1] - segment[1] * fraction)
}

function isOnLane(point: UnitPoint, lane: LaneRecord) {
  const nearest = Math.min(...lane.points.slice(1).map((end, index) => distanceToSegment(point, lane.points[index], end)))
  return nearest < lane.halfWidth - PAVEMENT_EDGE_MARGIN
}

function pavementFailures() {
  const pocketsNearby = testWorld().builtPockets
  return allTrees().flatMap((tree) => {
    const direction = tree.base.clone().normalize()
    const paved = pocketsNearby.find((built) => {
      if (surfaceDistance(direction, globeDirection(built.pocket)) > built.pocket.kit.flatRadius + POCKET_REACH_MARGIN) return false
      const point = unitsInFrame(placementAxes(built.pocket), direction)
      return built.parts.pavedAreas.some((area) => isOnPavedArea(point, area)) || built.parts.lanes.some((lane) => isOnLane(point, lane))
    })
    return paved ? [`${describeTree(tree)} grows out of pavement, rails or a lane in ${paved.id}`] : []
  })
}

describe('trees', () => {
  test('do not grow out of pavement, rails or lanes', () => {
    expect(failureReport('Trees on pavement', pavementFailures())).toBe('')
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
