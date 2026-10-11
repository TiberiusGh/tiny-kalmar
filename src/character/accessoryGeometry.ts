import { BufferGeometry, Group, Mesh } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toonMaterial } from '../render/toonMaterial'

function plainGeometry(geometry: BufferGeometry) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  flat.deleteAttribute('uv')
  return flat
}

export function movedTo<Geometry extends BufferGeometry>(geometry: Geometry, x: number, y: number, z: number) {
  geometry.translate(x, y, z)
  return geometry
}

export function coloredMesh(geometries: BufferGeometry[], color: string) {
  const merged = mergeGeometries(geometries.map(plainGeometry))
  if (!merged) throw new Error('Could not merge the accessory geometry')
  const mesh = new Mesh(merged, toonMaterial({ color, variation: 'none' }))
  mesh.castShadow = true
  return mesh
}

export function groupOf(...meshes: Mesh[]) {
  const group = new Group()
  group.add(...meshes)
  return group
}
