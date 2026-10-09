import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, Vector3 } from 'three'
import { SAND_STRIP_WIDTH, terrainSampleAt, type TerrainSample } from './terrain'

export const TOWN_GROUND_COLOR = new Color('#f0e8d4')
export const CITY_STREET_COLOR = new Color('#cbc1ae')
const SAND_COLOR = new Color('#f1e4b8')
const SEABED_COLOR = new Color('#cdbf8c')
const MESH_DETAIL = 36

function faceColor(sample: TerrainSample) {
  if (sample.surface === 'seabed') return SEABED_COLOR
  if (sample.surface === 'beach') return SAND_COLOR
  if (sample.surface === 'hidden') return TOWN_GROUND_COLOR
  if (sample.shoreDistance < SAND_STRIP_WIDTH) return SAND_COLOR
  return CITY_STREET_COLOR
}

function vertexKey(direction: Vector3) {
  return `${direction.x.toFixed(5)},${direction.y.toFixed(5)},${direction.z.toFixed(5)}`
}

export function cityGroundGeometry() {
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
    const color = faceColor(terrainSampleAt(faceCenter))
    corners.forEach((corner, cornerIndex) => {
      const key = vertexKey(corner)
      const radius = radiusByVertex.get(key) ?? terrainSampleAt(corner).meshRadius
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
