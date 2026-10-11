import { BufferGeometry, ConeGeometry, CylinderGeometry, Mesh, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toonMaterial } from '../render/toonMaterial'

export const CROWN_OFFSET = new Vector3(0, 0.21, 0.01)
export const CROWN_SCALE = 1

const CROWN_BAND_BOTTOM_RADIUS = 0.1
const CROWN_BAND_TOP_RADIUS = 0.11
const CROWN_BAND_HEIGHT = 0.06
const CROWN_BAND_SEGMENTS = 10
const CROWN_POINT_RADIUS = 0.025
const CROWN_POINT_HEIGHT = 0.07
const CROWN_POINT_COUNT = 5
const CROWN_COLOR = '#f2c54a'

function withoutUv(geometry: BufferGeometry) {
  geometry.deleteAttribute('uv')
  return geometry
}

function crownBandGeometry() {
  return withoutUv(new CylinderGeometry(CROWN_BAND_TOP_RADIUS, CROWN_BAND_BOTTOM_RADIUS, CROWN_BAND_HEIGHT, CROWN_BAND_SEGMENTS, 1, true))
}

function crownPointGeometry(index: number) {
  const angle = (index / CROWN_POINT_COUNT) * Math.PI * 2
  const point = withoutUv(new ConeGeometry(CROWN_POINT_RADIUS, CROWN_POINT_HEIGHT, 4))
  point.translate(
    Math.cos(angle) * CROWN_BAND_TOP_RADIUS,
    CROWN_BAND_HEIGHT / 2 + CROWN_POINT_HEIGHT / 2,
    Math.sin(angle) * CROWN_BAND_TOP_RADIUS,
  )
  return point
}

function crownGeometries() {
  const geometries = [crownBandGeometry()]
  for (let index = 0; index < CROWN_POINT_COUNT; index++) geometries.push(crownPointGeometry(index))
  return geometries
}

export function crownMesh(): Mesh {
  const merged = mergeGeometries(crownGeometries())
  if (!merged) throw new Error('Could not merge the crown geometry')
  return new Mesh(merged, toonMaterial({ color: CROWN_COLOR, variation: 'none' }))
}
