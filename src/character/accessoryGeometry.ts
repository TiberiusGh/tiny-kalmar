import { BufferGeometry, Color, Float32BufferAttribute, Group, Mesh, type Vector3 } from 'three'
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

export function coloredMesh(geometries: BufferGeometry[], color: string, glowShare = 0) {
  const merged = mergeGeometries(geometries.map(plainGeometry))
  if (!merged) throw new Error('Could not merge the accessory geometry')
  const material = toonMaterial({ color, variation: 'none' })
  material.emissive = new Color(color).multiplyScalar(glowShare)
  const mesh = new Mesh(merged, material)
  mesh.castShadow = true
  return mesh
}

export function groupOf(...meshes: Mesh[]) {
  const group = new Group()
  group.add(...meshes)
  return group
}

export function gridGeometry(columnCount: number, rowCount: number, pointAt: (column: number, row: number) => Vector3) {
  const positions: number[] = []
  const indices: number[] = []
  for (let row = 0; row <= rowCount; row++) {
    for (let column = 0; column <= columnCount; column++) positions.push(...pointAt(column, row).toArray())
  }
  const vertexAt = (column: number, row: number) => row * (columnCount + 1) + column
  for (let row = 0; row < rowCount; row++) {
    for (let column = 0; column < columnCount; column++) {
      indices.push(vertexAt(column, row), vertexAt(column + 1, row), vertexAt(column + 1, row + 1))
      indices.push(vertexAt(column, row), vertexAt(column + 1, row + 1), vertexAt(column, row + 1))
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}
