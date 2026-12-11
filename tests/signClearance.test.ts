import { describe, expect, test } from 'vitest'
import { Ray, Vector3, DoubleSide, type BufferGeometry } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pointFromFrame, type OrientedFrame } from '../src/kalmar/buildings/orientedFrame'
import { withoutColors } from '../src/kalmar/meshParts'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import { withSurfaceMapping } from '../src/kalmar/surfaceMapping'
import { placementMapping } from '../src/kalmar/world/globe'
import { emptyPocketParts } from '../src/kalmar/world/pocketKit'
import { failureReport, pocketsUnderTest, type BuiltPocket } from './support/worldFixture'

const SIGN_TOP_HEIGHTS: Record<string, number> = { signpost: 1.85, plaque: 1 }
const SIGN_CLEARANCE = 0.12
const SIGN_BOTTOM_HEIGHT = 0.15
const SAMPLE_OFFSETS = [-1, 0, 1]
const MAXIMUM_REPORTED_FAILURES = 500

type PocketParts = ReturnType<typeof emptyPocketParts>
type PocketMapping = ReturnType<typeof placementMapping>
type UnitPoint = [number, number]

function collectSceneryGeometries(parts: PocketParts): BufferGeometry[] {
  const geometries: BufferGeometry[] = []
  if (!parts.structure.isEmpty()) {
    geometries.push(parts.structure.toGeometry())
  }
  if (!parts.details.isEmpty()) {
    geometries.push(parts.details.toGeometry())
  }
  for (const tree of parts.trees) {
    geometries.push(tree.trunk)
    geometries.push(...tree.crowns)
  }
  return geometries
}

function sceneryWithoutSigns(built: BuiltPocket): MeshBVH | null {
  const parts = emptyPocketParts()
  withSurfaceMapping(placementMapping(built.pocket), () => built.pocket.kit.build(parts))
  const nonIndexed = collectSceneryGeometries(parts).map((geometry) => (geometry.index ? geometry.toNonIndexed() : geometry))
  if (nonIndexed.length === 0) return null
  const merged = mergeGeometries(withoutColors(nonIndexed))
  if (merged === null) return null
  return new MeshBVH(merged)
}

function signSolids(built: BuiltPocket) {
  return built.parts.solids.filter((solid) => solid.kind in SIGN_TOP_HEIGHTS)
}

function samplePoints(frame: OrientedFrame): UnitPoint[] {
  const alongExtent = frame.halfLength + SIGN_CLEARANCE
  const acrossExtent = frame.halfWidth + SIGN_CLEARANCE
  const points: UnitPoint[] = []
  for (const along of SAMPLE_OFFSETS) {
    for (const across of SAMPLE_OFFSETS) {
      points.push(pointFromFrame(frame, along * alongExtent, across * acrossExtent))
    }
  }
  return points
}

function blockingHeight(mapping: PocketMapping, bvh: MeshBVH, point: UnitPoint, topHeight: number) {
  const direction: Vector3 = mapping.directionAt(point)
  const origin = direction.clone().multiplyScalar(LAND_TOP_RADIUS + topHeight)
  const hit = bvh.raycastFirst(new Ray(origin, direction.clone().negate()), DoubleSide)
  if (hit === null) return null
  const height = topHeight - hit.distance
  return height > SIGN_BOTTOM_HEIGHT ? height : null
}

function highestBlockingHeight(built: BuiltPocket, bvh: MeshBVH, frame: OrientedFrame, topHeight: number) {
  const mapping = placementMapping(built.pocket)
  const heights = samplePoints(frame).flatMap((point) => blockingHeight(mapping, bvh, point, topHeight) ?? [])
  return heights.length === 0 ? null : Math.max(...heights)
}

function signFailures(built: BuiltPocket): string[] {
  const bvh = sceneryWithoutSigns(built)
  if (bvh === null) return []
  const failures: string[] = []
  for (const sign of signSolids(built)) {
    const height = highestBlockingHeight(built, bvh, sign.frame, SIGN_TOP_HEIGHTS[sign.kind])
    if (height !== null)
      failures.push(
        `${built.id} ${sign.kind}@${JSON.stringify(sign.frame.centre.map((value) => Number(value.toFixed(2))))} passes through scenery ${height.toFixed(2)} high`,
      )
  }
  return failures
}

const builtPockets = pocketsUnderTest()

describe.each(builtPockets.map((built): [string, BuiltPocket] => [built.id, built]))('signs in %s', (_, built) => {
  test('signs stand clear of other scenery', () => {
    expect(failureReport('Signs inside scenery', signFailures(built), MAXIMUM_REPORTED_FAILURES)).toBe('')
  })
})
