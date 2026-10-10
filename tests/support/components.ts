import { Box3, BufferGeometry, Vector3 } from 'three'

export interface MeshComponent {
  triangleIndices: number[]
  vertices: Vector3[]
  bounds: Box3
}

const WELD_PRECISION = 1000

function vertexKey(geometry: BufferGeometry, vertexIndex: number) {
  const positions = geometry.getAttribute('position')
  const x = Math.round(positions.getX(vertexIndex) * WELD_PRECISION)
  const y = Math.round(positions.getY(vertexIndex) * WELD_PRECISION)
  const z = Math.round(positions.getZ(vertexIndex) * WELD_PRECISION)
  return `${x},${y},${z}`
}

function createUnionFind(size: number) {
  const parents = Array.from({ length: size }, (_, index) => index)
  function find(index: number): number {
    while (parents[index] !== index) {
      parents[index] = parents[parents[index]]
      index = parents[index]
    }
    return index
  }
  function union(first: number, second: number) {
    parents[find(first)] = find(second)
  }
  return { find, union }
}

export function meshComponents(geometry: BufferGeometry): MeshComponent[] {
  const positions = geometry.getAttribute('position')
  const triangleCount = positions.count / 3
  const unionFind = createUnionFind(triangleCount)
  const firstTriangleByVertex = new Map<string, number>()
  for (let triangle = 0; triangle < triangleCount; triangle++) {
    for (let corner = 0; corner < 3; corner++) {
      const key = vertexKey(geometry, triangle * 3 + corner)
      const existing = firstTriangleByVertex.get(key)
      if (existing === undefined) firstTriangleByVertex.set(key, triangle)
      else unionFind.union(triangle, existing)
    }
  }
  const groups = new Map<number, number[]>()
  for (let triangle = 0; triangle < triangleCount; triangle++) {
    const root = unionFind.find(triangle)
    const group = groups.get(root) ?? []
    group.push(triangle)
    groups.set(root, group)
  }
  return [...groups.values()].map((triangleIndices) => {
    const vertices = triangleIndices.flatMap((triangle) => [0, 1, 2].map((corner) => new Vector3().fromBufferAttribute(positions, triangle * 3 + corner)))
    return { triangleIndices, vertices, bounds: new Box3().setFromPoints(vertices) }
  })
}
