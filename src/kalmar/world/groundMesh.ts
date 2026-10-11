import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, Vector3 } from 'three'
import { terrainSampleAt, type SurfaceKind } from './terrain'

const SURFACE_COLORS: Record<SurfaceKind, Color> = {
  seabed: new Color('#cdbf8c'),
  beach: new Color('#e9dcb6'),
  sand: new Color('#e9dcb6'),
  meadow: new Color('#9ec27e'),
  hill: new Color('#8bb373'),
}
const MESH_DETAIL = 56

function vertexKey(direction: Vector3) {
  return `${direction.x.toFixed(5)},${direction.y.toFixed(5)},${direction.z.toFixed(5)}`
}

export function groundGeometry() {
  const geometry = new IcosahedronGeometry(1, MESH_DETAIL)
  geometry.deleteAttribute('uv')
  geometry.deleteAttribute('normal')
  const positions = geometry.getAttribute('position')
  const radiusByVertex = new Map<string, number>()
  const colors = new Float32Array(positions.count * 3)
  const corners = [new Vector3(), new Vector3(), new Vector3()]
  const faceCenter = new Vector3()

  for (let faceStart = 0; faceStart < positions.count; faceStart += 3) {
    faceCenter.set(0, 0, 0)
    corners.forEach((corner, cornerIndex) => {
      corner.fromBufferAttribute(positions, faceStart + cornerIndex)
      faceCenter.add(corner)
    })
    const color = SURFACE_COLORS[terrainSampleAt(faceCenter).surface]
    corners.forEach((corner, cornerIndex) => {
      const key = vertexKey(corner)
      const radius = radiusByVertex.get(key) ?? terrainSampleAt(corner).radius
      radiusByVertex.set(key, radius)
      corner.multiplyScalar(radius)
      positions.setXYZ(faceStart + cornerIndex, corner.x, corner.y, corner.z)
      color.toArray(colors, (faceStart + cornerIndex) * 3)
    })
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry as BufferGeometry
}
