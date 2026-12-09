import { BufferGeometry, DoubleSide, Ray, Triangle, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MeshBVH } from 'three-mesh-bvh'
import { describe, expect, test } from 'vitest'
import { SEA_RADIUS } from '../src/kalmar/projection'
import {
  globeDirection,
  placementMapping,
  surfaceDistance
} from '../src/kalmar/world/globe'
import { shoreAt } from '../src/kalmar/world/water'
import { terrainRadiusAt } from '../src/kalmar/world/terrain'
import { meshComponents, type MeshComponent } from './support/components'
import {
  failureReport,
  localPoint,
  pocketsUnderTest,
  testWorld,
  type BuiltPocket
} from './support/worldFixture'

const TOUCH_TOLERANCE = 0.12
const PENETRATION_DEPTH = 0.12
const MINIMUM_CONTAINER_SIZE = 0.6
const TRUNK_CLEARANCE = 1.3
const CROWN_REACH = 2

function positionsOnly(geometry: BufferGeometry) {
  const stripped = new BufferGeometry()
  stripped.setAttribute(
    'position',
    (geometry.index ? geometry.toNonIndexed() : geometry).getAttribute(
      'position'
    )
  )
  return stripped
}

function pocketGeometry(built: BuiltPocket) {
  const pieces = [
    built.structure,
    built.details,
    ...built.trees.flatMap((tree) => [tree.trunk, ...tree.crowns])
  ].filter((piece): piece is BufferGeometry => piece !== null)
  return mergeGeometries(pieces.map(positionsOnly))
}

function componentIdsPerVertex(
  components: MeshComponent[],
  vertexCount: number
) {
  const ids = new Int32Array(vertexCount)
  components.forEach((component, componentId) => {
    for (const triangle of component.triangleIndices)
      ids.fill(componentId, triangle * 3, triangle * 3 + 3)
  })
  return ids
}

function createTouchQuery(geometry: BufferGeometry, componentIds: Int32Array) {
  const bvh = new MeshBVH(geometry)
  const index = geometry.index!
  const closest = new Vector3()
  return function touchesOtherComponent(point: Vector3, ownComponent: number) {
    return bvh.shapecast({
      intersectsBounds: (box) => box.distanceToPoint(point) <= TOUCH_TOLERANCE,
      intersectsTriangle: (triangle: Triangle, triangleIndex: number) => {
        if (componentIds[index.getX(triangleIndex * 3)] === ownComponent)
          return false
        return (
          triangle.closestPointToPoint(point, closest).distanceTo(point) <=
          TOUCH_TOLERANCE
        )
      }
    })
  }
}

function createGroundQuery() {
  const { planet, waterCollider } = testWorld()
  const groundBvh = new MeshBVH(positionsOnly(planet.collisionGeometry))
  const closest = new Vector3()
  const touches = (bvh: MeshBVH, point: Vector3) =>
    bvh.shapecast({
      intersectsBounds: (box) => box.distanceToPoint(point) <= TOUCH_TOLERANCE,
      intersectsTriangle: (triangle: Triangle) =>
        triangle.closestPointToPoint(point, closest).distanceTo(point) <=
        TOUCH_TOLERANCE
    })
  return (point: Vector3) =>
    touches(groundBvh, point) || touches(waterCollider.bvh, point)
}

function isClosedSolid(component: MeshComponent) {
  const edgeUses = new Map<string, number>()
  const key = (vertex: Vector3) =>
    `${Math.round(vertex.x * 1000)},${Math.round(vertex.y * 1000)},${Math.round(vertex.z * 1000)}`
  for (let corner = 0; corner < component.vertices.length; corner += 3) {
    const keys = [0, 1, 2].map((offset) =>
      key(component.vertices[corner + offset])
    )
    for (const [first, second] of [
      [0, 1],
      [1, 2],
      [2, 0]
    ]) {
      const edge = [keys[first], keys[second]].sort().join('|')
      edgeUses.set(edge, (edgeUses.get(edge) ?? 0) + 1)
    }
  }
  return [...edgeUses.values()].every((uses) => uses === 2)
}

function solidContainer(component: MeshComponent) {
  const geometry = new BufferGeometry().setFromPoints(component.vertices)
  const bvh = new MeshBVH(geometry)
  const ray = new Ray()
  return {
    bounds: component.bounds,
    containsDeeply(point: Vector3) {
      if (!component.bounds.containsPoint(point)) return false
      ray.set(point, new Vector3(0.577, 0.577, 0.577))
      const crossings = bvh.raycast(ray, DoubleSide).length
      if (crossings % 2 === 0) return false
      return (
        (bvh.closestPointToPoint(point, {})?.distance ?? 0) > PENETRATION_DEPTH
      )
    }
  }
}

function centreOf(component: MeshComponent) {
  return component.bounds.getCenter(new Vector3())
}

function piercesWaterSurface(component: MeshComponent) {
  const radii = component.vertices.map((vertex) => vertex.length())
  return Math.min(...radii) < SEA_RADIUS && Math.max(...radii) > SEA_RADIUS
}

function isTouchedByOthers(
  component: MeshComponent,
  componentId: number,
  geometry: BufferGeometry,
  componentIds: Int32Array
) {
  const componentBvh = new MeshBVH(
    new BufferGeometry().setFromPoints(component.vertices)
  )
  const reach = component.bounds.clone().expandByScalar(TOUCH_TOLERANCE)
  const positions = geometry.getAttribute('position')
  const vertex = new Vector3()
  for (let index = 0; index < positions.count; index++) {
    if (componentIds[index] === componentId) continue
    vertex.fromBufferAttribute(positions, index)
    if (!reach.containsPoint(vertex)) continue
    const closest = componentBvh.closestPointToPoint(vertex, {})
    if (closest && closest.distance <= TOUCH_TOLERANCE) return true
  }
  return false
}

function floatingFailures(built: BuiltPocket) {
  if (!built.structure && !built.details && built.trees.length === 0) return []
  const geometry = pocketGeometry(built)
  const components = meshComponents(geometry)
  const componentIds = componentIdsPerVertex(
    components,
    geometry.getAttribute('position').count
  )
  const touchesOther = createTouchQuery(geometry, componentIds)
  const touchesGround = createGroundQuery()
  return components.flatMap((component, componentId) => {
    const isSupported =
      piercesWaterSurface(component) ||
      component.vertices.some(
        (vertex) => touchesGround(vertex) || touchesOther(vertex, componentId)
      )
    if (isSupported) return []
    if (isTouchedByOthers(component, componentId, geometry, componentIds))
      return []
    return [
      `${built.id} ${JSON.stringify(localPoint(built.pocket, centreOf(component)))} floating piece (${component.vertices.length / 3} triangles)`
    ]
  })
}

function penetrationFailures(built: BuiltPocket) {
  if (!built.structure) return []
  const structureComponents = meshComponents(positionsOnly(built.structure))
  const treeComponents = built.trees.flatMap((tree) =>
    meshComponents(
      mergeGeometries([tree.trunk, ...tree.crowns].map(positionsOnly))
    )
  )
  const intruders = [...structureComponents, ...treeComponents]
  const containers = structureComponents.filter(
    (component) =>
      isClosedSolid(component) &&
      component.bounds.getSize(new Vector3()).length() > MINIMUM_CONTAINER_SIZE
  )
  const failures: string[] = []
  for (const container of containers) {
    const solid = solidContainer(container)
    for (const intruder of intruders) {
      if (
        intruder === container ||
        !intruder.bounds.intersectsBox(solid.bounds)
      )
        continue
      const buriedVertex = intruder.vertices.find((vertex) =>
        solid.containsDeeply(vertex)
      )
      if (!buriedVertex) continue
      failures.push(
        `${built.id} ${JSON.stringify(localPoint(built.pocket, buriedVertex))} piece (${intruder.vertices.length / 3} tris) sticks into solid at ${JSON.stringify(localPoint(built.pocket, centreOf(container)))}`
      )
    }
  }
  return failures
}

function treesUnderStructureFailures(built: BuiltPocket) {
  const { collider } = testWorld()
  return built.trees.flatMap((tree, treeIndex) => {
    tree.trunk.computeBoundingBox()
    const base = tree.trunk.boundingBox!.getCenter(new Vector3())
    const up = base.clone().normalize()
    const start = base.clone().addScaledVector(up, TRUNK_CLEARANCE)
    const hit = collider.raycastFirst(start, up, CROWN_REACH)
    if (!hit) return []
    return [
      `${built.id} ${JSON.stringify(localPoint(built.pocket, base))} tree ${treeIndex} grows into something ${(TRUNK_CLEARANCE + hit.distance).toFixed(1)} above its base`
    ]
  })
}

const DISC_TOLERANCE = 0.5

function outsideDiscFailures(built: BuiltPocket) {
  const centre = globeDirection(built.pocket)
  const limit = built.pocket.kit.flatRadius + DISC_TOLERANCE
  const pieces = [
    built.structure,
    ...built.trees.map((tree) => tree.trunk)
  ].filter((piece): piece is BufferGeometry => piece !== null)
  return pieces.flatMap((piece) => {
    const positions = piece.getAttribute('position')
    const failures: string[] = []
    for (let index = 0; index < positions.count; index += 3) {
      const vertex = new Vector3().fromBufferAttribute(positions, index)
      const distance = surfaceDistance(centre, vertex.clone().normalize())
      if (distance > limit && vertex.length() > SEA_RADIUS - 0.2)
        failures.push(
          `${built.id} ${JSON.stringify(localPoint(built.pocket, vertex))} is ${distance.toFixed(1)} from the centre (flatRadius ${built.pocket.kit.flatRadius})`
        )
    }
    return failures.slice(0, 5)
  })
}

const MAXIMUM_INNER_GAP = 3
const DENSITY_SAMPLE_STEP = 1
const DENSITY_EDGE_MARGIN = 1.5

function contentPoints(built: BuiltPocket) {
  const pieces = [
    built.structure,
    built.details,
    ...built.trees.map((tree) => tree.trunk)
  ].filter((piece): piece is BufferGeometry => piece !== null)
  return pieces.flatMap((piece) => {
    const positions = piece.getAttribute('position')
    const points: Vector3[] = []
    for (let index = 0; index < positions.count; index += 3)
      points.push(
        new Vector3().fromBufferAttribute(positions, index).normalize()
      )
    return points
  })
}

function sparseSpotFailures(built: BuiltPocket) {
  const radius = built.pocket.kit.flatRadius - DENSITY_EDGE_MARGIN
  if (radius <= 0) return []
  const mapping = placementMapping(built.pocket)
  const content = contentPoints(built)
  const failures: string[] = []
  for (let east = -radius; east <= radius; east += DENSITY_SAMPLE_STEP) {
    for (let north = -radius; north <= radius; north += DENSITY_SAMPLE_STEP) {
      if (Math.hypot(east, north) > radius) continue
      const direction = mapping.directionAt([east, north])
      if (shoreAt(direction)?.isWater) continue
      const nearest = content.reduce(
        (best, point) => Math.min(best, surfaceDistance(direction, point)),
        Infinity
      )
      if (nearest > MAXIMUM_INNER_GAP)
        failures.push(
          `${built.id} [${east.toFixed(1)},${north.toFixed(1)}] is ${nearest.toFixed(1)} units from any content`
        )
    }
  }
  return failures
}

const WATERLINE_BAND_BELOW = 0.6
const LAND_TOP_ABOVE_SEA = 0.3
const MINIMUM_WATER_DEPTH = 0.15

function strandedFailures(built: BuiltPocket) {
  if (!built.structure) return []
  return meshComponents(positionsOnly(built.structure)).flatMap((component) => {
    const radii = component.vertices.map((vertex) => vertex.length())
    const lowest = Math.min(...radii)
    const highest = Math.max(...radii)
    const sitsAtWaterline =
      lowest > SEA_RADIUS - WATERLINE_BAND_BELOW &&
      lowest < SEA_RADIUS + 0.1 &&
      highest < SEA_RADIUS + LAND_TOP_ABOVE_SEA
    if (!sitsAtWaterline) return []
    const centre = centreOf(component).normalize()
    const depth = SEA_RADIUS - terrainRadiusAt(centre)
    if (depth >= MINIMUM_WATER_DEPTH) return []
    return [
      `${built.id} ${JSON.stringify(localPoint(built.pocket, centre))} boat-like piece at the waterline has only ${depth.toFixed(2)} water under it`
    ]
  })
}

const WATER_SPANS_OTHER_POCKETS = new Set(['kalmarsund'])

function waterOutsideDiscFailures(built: BuiltPocket) {
  if (WATER_SPANS_OTHER_POCKETS.has(built.id)) return []
  const limit = built.pocket.kit.flatRadius + DISC_TOLERANCE
  return built.pocket.kit.waterBodies.flatMap((body, bodyIndex) =>
    body.points.flatMap((point, pointIndex) => {
      const reach = Math.hypot(point[0], point[1]) + body.radii[pointIndex]
      if (reach <= limit) return []
      return [
        `${built.id} water body ${bodyIndex} point ${JSON.stringify(point)} with radius ${body.radii[pointIndex]} reaches ${reach.toFixed(1)} from the centre (flatRadius ${built.pocket.kit.flatRadius})`
      ]
    })
  )
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))(
  'pocket %s',
  (_, built) => {
    test('content stays inside its flat disc', () => {
      expect(
        failureReport('Outside the disc', outsideDiscFailures(built))
      ).toBe('')
    })
    test('water stays inside its flat disc', () => {
      expect(
        failureReport('Water outside the disc', waterOutsideDiscFailures(built))
      ).toBe('')
    })
    test('dense inside: no empty patch wider than 3 units', () => {
      expect(failureReport('Sparse spots', sparseSpotFailures(built), 10)).toBe(
        ''
      )
    })
    test('boats and buoys float in real water', () => {
      expect(
        failureReport('Stranded at the waterline', strandedFailures(built))
      ).toBe('')
    })
    test('no floating pieces', () => {
      expect(failureReport('Floating pieces', floatingFailures(built))).toBe('')
    })
    test('no pieces stuck inside other solids', () => {
      expect(failureReport('Penetrations', penetrationFailures(built))).toBe('')
    })
    test('trees are not under or inside structures', () => {
      expect(
        failureReport('Trees in structures', treesUnderStructureFailures(built))
      ).toBe('')
    })
  }
)
