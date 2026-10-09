import { BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, MathUtils, Vector3 } from 'three'
import { fractalNoise } from '../../planet/noise'
import { stableRandom } from '../meshParts'
import { SAND_STRIP_WIDTH, TOWN_BLEND_DISTANCE, terrainSampleAt, type TerrainSample } from './terrain'

export const TOWN_GROUND_COLOR = new Color('#f0e8d4')
const SAND_COLOR = new Color('#f1e4b8')
const SEABED_COLOR = new Color('#cdbf8c')
const MEADOW_SHADE_COLORS = { dark: new Color('#78b85a'), middle: new Color('#8fd16a'), light: new Color('#a4dc78') }
const MESH_DETAIL = 48
const PATCH_FREQUENCY = 3.3
const PATCH_SEED = 77
const FACE_BRIGHTNESS_JITTER = 0.05

function meadowColor(direction: Vector3, faceIndex: number) {
  const patch = fractalNoise(direction.x * PATCH_FREQUENCY, direction.y * PATCH_FREQUENCY, direction.z * PATCH_FREQUENCY, PATCH_SEED, 2)
  const darkWeight = MathUtils.smoothstep(-patch, 0.05, 0.3)
  const lightWeight = MathUtils.smoothstep(patch, 0.1, 0.35)
  const color = MEADOW_SHADE_COLORS.middle.clone()
  color.lerp(MEADOW_SHADE_COLORS.dark, darkWeight)
  color.lerp(MEADOW_SHADE_COLORS.light, lightWeight)
  const brightness = 1 + (stableRandom(faceIndex) - 0.5) * 2 * FACE_BRIGHTNESS_JITTER
  return color.multiplyScalar(brightness)
}

function faceColor(sample: TerrainSample, direction: Vector3, faceIndex: number) {
  if (sample.surface === 'seabed') return SEABED_COLOR
  if (sample.surface === 'beach') return SAND_COLOR
  if (sample.surface === 'hidden') return TOWN_GROUND_COLOR
  if (sample.shoreDistance < SAND_STRIP_WIDTH) return SAND_COLOR
  const meadow = meadowColor(direction, faceIndex)
  return TOWN_GROUND_COLOR.clone().lerp(meadow, MathUtils.smoothstep(sample.townDistance, 0, TOWN_BLEND_DISTANCE))
}

function vertexKey(direction: Vector3) {
  return `${direction.x.toFixed(5)},${direction.y.toFixed(5)},${direction.z.toFixed(5)}`
}

export function countrysideGeometry() {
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
    const color = faceColor(terrainSampleAt(faceCenter), faceCenter.clone().normalize(), faceStart / 3)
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
