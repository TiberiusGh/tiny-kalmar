import { BufferGeometry, Float32BufferAttribute, Matrix4, Triangle, Vector3, type Mesh } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { describe, expect, test } from 'vitest'
import type { SceneEntity } from '../src/kalmar/world/sceneEntities'
import { createRides } from '../src/kalmar/world/rides/rides'
import { meshComponents } from './support/components'
import { failureReport, localPoint, pocketsUnderTest, testWorld, type BuiltPocket } from './support/worldFixture'

const ATTACH_TOLERANCE = 0.02
const SHRINK_FOR_CONTACT = 0.97
const RIDE_SAMPLE_SECONDS = 0.5
const RIDE_SIMULATED_SECONDS = 75
const JOINED_BY_DESIGN = [
  ['wall', 'wall'],
  ['castle', 'wall'],
  ['hedge', 'hedge'],
  ['fence', 'fence'],
  ['tunnel', 'ride'],
]

function geometryOf(positions: ArrayLike<number>) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(Array.from(positions), 3))
  geometry.computeBoundingBox()
  return geometry
}

function shrunkAboutCentre(positions: number[], centre: Vector3) {
  const shrunk: number[] = []
  for (let index = 0; index < positions.length; index += 3) {
    const point = new Vector3(positions[index], positions[index + 1], positions[index + 2]).sub(centre).multiplyScalar(SHRINK_FOR_CONTACT).add(centre)
    shrunk.push(point.x, point.y, point.z)
  }
  return geometryOf(shrunk)
}

function isJoinedByDesign(first: string, second: string) {
  return JOINED_BY_DESIGN.some(([a, b]) => (a === first && b === second) || (a === second && b === first))
}

function where(built: BuiltPocket, point: Vector3) {
  return JSON.stringify(localPoint(built.pocket, point.clone().normalize()).map((value: number) => Number(value.toFixed(1))))
}

function solidTriangleCount(built: BuiltPocket) {
  return (built.structure?.getAttribute('position').count ?? 0) / 3
}

function untaggedFailures(built: BuiltPocket) {
  const tagged = built.parts.entities.reduce((total, entity) => total + entity.positions.length / 9, 0)
  const untagged = solidTriangleCount(built) - tagged
  return untagged > 0 ? [`${built.id} has ${untagged} solid triangles that belong to no named asset`] : []
}

interface MeasuredAsset {
  entity: SceneEntity
  bvh: MeshBVH
  bounds: NonNullable<BufferGeometry['boundingBox']>
  centre: Vector3
}

function measuredAssets(built: BuiltPocket): MeasuredAsset[] {
  return built.parts.entities.map((entity) => {
    const geometry = geometryOf(entity.positions)
    const bounds = geometry.boundingBox!
    return { entity, bvh: new MeshBVH(geometry), bounds, centre: bounds.getCenter(new Vector3()) }
  })
}

function cuttingFailures(built: BuiltPocket) {
  const assets = measuredAssets(built)
  const failures: string[] = []
  assets.forEach((first, firstIndex) => {
    for (const second of assets.slice(firstIndex + 1)) {
      if (!first.bounds.intersectsBox(second.bounds) || isJoinedByDesign(first.entity.kind, second.entity.kind)) continue
      if (!first.bvh.intersectsGeometry(shrunkAboutCentre(second.entity.positions, second.centre), new Matrix4())) continue
      failures.push(`${built.id} ${first.entity.kind}@${where(built, first.centre)} cuts into ${second.entity.kind}@${where(built, second.centre)}`)
    }
  })
  return failures
}

function detachedPieceFailures(built: BuiltPocket) {
  const { groundCollider } = testWorld()
  const failures: string[] = []
  for (const asset of built.parts.entities) {
    const geometry = geometryOf(asset.positions)
    const pieces = meshComponents(geometry)
    const bvh = new MeshBVH(geometry)
    const pieceOfTriangle = new Int32Array(asset.positions.length / 9)
    pieces.forEach((piece, pieceIndex) => piece.triangleIndices.forEach((triangle) => (pieceOfTriangle[triangle] = pieceIndex)))
    const closest = new Vector3()
    pieces.forEach((piece, pieceIndex) => {
      const touchesGround = piece.vertices.some((vertex) => groundCollider.bvh.closestPointToPoint(vertex, {}, 0, ATTACH_TOLERANCE) !== null)
      if (touchesGround) return
      const touchesOtherPiece = piece.vertices.some((vertex) =>
        bvh.shapecast({
          intersectsBounds: (box) => box.distanceToPoint(vertex) <= ATTACH_TOLERANCE,
          intersectsTriangle: (triangle: Triangle, triangleIndex: number) =>
            pieceOfTriangle[triangleIndex] !== pieceIndex && triangle.closestPointToPoint(vertex, closest).distanceTo(vertex) <= ATTACH_TOLERANCE,
        }),
      )
      if (!touchesOtherPiece) failures.push(`${built.id} ${asset.kind} has a loose piece at ${where(built, piece.bounds.getCenter(new Vector3()))}`)
    })
  }
  return failures
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))('assets in %s', (_, built) => {
  test('every solid piece belongs to a named asset', () => {
    expect(failureReport('Untagged geometry', untaggedFailures(built))).toBe('')
  })

  test('assets never cut into one another', () => {
    expect(failureReport('Assets cutting into each other', cuttingFailures(built))).toBe('')
  })

  test('every piece of an asset is attached to the ground or to another piece', () => {
    expect(failureReport('Loose pieces', detachedPieceFailures(built))).toBe('')
  })
})

function ownSupportIndex(assets: MeasuredAsset[], anchor: Vector3) {
  const containing = assets.map((asset, index) => ({ index, distance: asset.bounds.containsPoint(anchor) ? asset.centre.distanceTo(anchor) : Infinity }))
  return containing.reduce((best, candidate) => (candidate.distance < best.distance ? candidate : best)).index
}

function movingPartHits(mesh: Mesh, others: { asset: MeasuredAsset; built: BuiltPocket }[], built: BuiltPocket) {
  mesh.updateMatrixWorld(true)
  return others
    .filter(({ asset }) => asset.bvh.intersectsGeometry(mesh.geometry, mesh.matrixWorld))
    .map(({ asset }) => `${mesh.name} sweeps through ${asset.entity.kind}@${where(built, asset.centre)}`)
}

function rideSweepFailures() {
  const built = testWorld().builtPockets.find((candidate) => candidate.id === 'farjestaden')!
  const assets = measuredAssets(built)
  const rides = createRides()
  const wheelSupport = ownSupportIndex(assets, rides.ferrisWheel.hubPosition)
  const coasterSupport = ownSupportIndex(assets, rides.coaster.cars[0].position)
  const wheelOthers = assets.filter((_, index) => index !== wheelSupport).map((asset) => ({ asset, built }))
  const coasterOthers = assets.filter((asset, index) => index !== coasterSupport && asset.entity.kind !== 'tunnel').map((asset) => ({ asset, built }))
  const failures = new Set<string>()
  for (let seconds = 0; seconds < RIDE_SIMULATED_SECONDS; seconds += RIDE_SAMPLE_SECONDS) {
    rides.update({ elapsedSeconds: seconds, deltaSeconds: RIDE_SAMPLE_SECONDS })
    for (const gondola of rides.ferrisWheel.gondolas) movingPartHits(gondola.mesh, wheelOthers, built).forEach((failure) => failures.add(failure))
    for (const car of rides.coaster.cars) movingPartHits(car, coasterOthers, built).forEach((failure) => failures.add(failure))
  }
  return [...failures]
}

describe('rides', () => {
  test('moving gondolas and coaster cars never sweep through other assets', () => {
    expect(failureReport('Ride sweep collisions', rideSweepFailures())).toBe('')
  })
})
