import { BufferGeometry, Color, Float32BufferAttribute, Mesh } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toonMaterial, type SurfaceVariation } from '../render/toonMaterial'

export function paintedGeometry(geometry: BufferGeometry, color: Color) {
  const vertexCount = geometry.getAttribute('position').count
  const colors = new Float32Array(vertexCount * 3)
  for (let index = 0; index < vertexCount; index++) color.toArray(colors, index * 3)
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

export function stableRandom(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453
  return value - Math.floor(value)
}

export function pick<T>(items: T[], seed: number) {
  return items[Math.floor(stableRandom(seed) * items.length)]
}

export function mergedMesh(name: string, geometries: BufferGeometry[], castShadow: boolean, variation: SurfaceVariation = 'standard') {
  const mesh = new Mesh(mergeGeometries(geometries), toonMaterial({ vertexColors: true, variation }))
  mesh.name = name
  mesh.castShadow = castShadow
  mesh.receiveShadow = true
  return mesh
}

export function withoutColors(geometries: BufferGeometry[]) {
  return geometries.map((geometry) => {
    const stripped = geometry.clone()
    stripped.deleteAttribute('color')
    return stripped
  })
}
