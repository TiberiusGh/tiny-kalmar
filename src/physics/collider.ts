import { BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Ray, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { MeshBVH } from 'three-mesh-bvh'

export interface RayHit {
  distance: number
  point: Vector3
  normal: Vector3
}

export interface Collider {
  mesh: Mesh
  bvh: MeshBVH
  raycastFirst(origin: Vector3, direction: Vector3, maxDistance: number): RayHit | null
}

function positionsOnly(geometry: BufferGeometry) {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry.clone()
  const stripped = new BufferGeometry()
  stripped.setAttribute('position', nonIndexed.getAttribute('position'))
  return stripped
}

export function createCollider(worldSpaceGeometries: BufferGeometry[]): Collider {
  const merged = mergeGeometries(worldSpaceGeometries.map(positionsOnly))
  const bvh = new MeshBVH(merged)
  const mesh = new Mesh(merged, new MeshBasicMaterial({ side: DoubleSide }))
  mesh.name = 'collider'

  const ray = new Ray()

  function raycastFirst(origin: Vector3, direction: Vector3, maxDistance: number) {
    ray.set(origin, direction)
    const hit = bvh.raycastFirst(ray, DoubleSide)
    if (!hit) return null
    if (hit.distance > maxDistance) return null
    return { distance: hit.distance, point: hit.point.clone(), normal: hit.face?.normal.clone() ?? new Vector3() }
  }

  return { mesh, bvh, raycastFirst }
}
