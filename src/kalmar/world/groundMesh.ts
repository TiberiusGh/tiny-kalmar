import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, Vector3 } from 'three'
import { terrainSampleAt, type SurfaceKind } from './terrain'

const SURFACE_COLORS: Record<SurfaceKind, Color> = {
  seabed: new Color('#cdbf8c'),
  beach: new Color('#e9dcb6'),
  sand: new Color('#e9dcb6'),
  meadow: new Color('#9ec27e'),
  hill: new Color('#8bb373'),
}
const MESH_DETAIL = 80
const ROCK_COLOR = new Color('#a9a597')
const ROCK_DARK_COLOR = new Color('#8f8b7f')
const STEEP_UPNESS = 0.78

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
  paintSteepFacesAsRock(positions, colors)
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry as BufferGeometry
}

function faceUpness(corners: Vector3[]) {
  const normal = corners[1].clone().sub(corners[0]).cross(corners[2].clone().sub(corners[0])).normalize()
  const centre = corners[0].clone().add(corners[1]).add(corners[2]).normalize()
  return Math.abs(normal.dot(centre))
}

function rockColorFor(corners: Vector3[]) {
  const band = Math.floor((corners[0].length() + corners[1].length() + corners[2].length()) * 4) % 2
  return band === 0 ? ROCK_COLOR : ROCK_DARK_COLOR
}

function paintSteepFacesAsRock(positions: BufferGeometry['attributes']['position'], colors: Float32Array) {
  const corners = [new Vector3(), new Vector3(), new Vector3()]
  for (let faceStart = 0; faceStart < positions.count; faceStart += 3) {
    corners.forEach((corner, cornerIndex) => corner.fromBufferAttribute(positions, faceStart + cornerIndex))
    if (faceUpness(corners) >= STEEP_UPNESS) continue
    const rock = rockColorFor(corners)
    for (let cornerIndex = 0; cornerIndex < 3; cornerIndex++) rock.toArray(colors, (faceStart + cornerIndex) * 3)
  }
}
