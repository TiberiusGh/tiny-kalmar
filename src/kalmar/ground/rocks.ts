import { asEntity } from '../world/sceneEntities'
import { BufferGeometry, Color, Float32BufferAttribute, Matrix4, Quaternion, Vector3 } from 'three'
import { surfacePoint } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import { stableRandom } from '../meshParts'
import type { UnitPoint } from '../sphericalGeometry'
import { natureHalfWidth, natureSolidCorners, type NatureModelName } from './natureModels'

export interface RockRing {
  radius: number
  height: number
  lean?: number
}

export interface RockPalette {
  light: Color
  dark: Color
  lichens: Color[]
  lichenChance: number
  isBanded: boolean
}

export const GRANITE: RockPalette = {
  light: new Color('#a7a49c'),
  dark: new Color('#6f6d6a'),
  lichens: [new Color('#c3c088'), new Color('#c99f6e'), new Color('#9fae7c')],
  lichenChance: 0.28,
  isBanded: false,
}
export const PINK_GRANITE: RockPalette = {
  light: new Color('#b89a8e'),
  dark: new Color('#7d6863'),
  lichens: [new Color('#c3c088'), new Color('#9fae7c')],
  lichenChance: 0.3,
  isBanded: false,
}
export const LIMESTONE: RockPalette = {
  light: new Color('#cfc9b8'),
  dark: new Color('#9c968a'),
  lichens: [new Color('#d6b47a'), new Color('#b7b98a')],
  lichenChance: 0.25,
  isBanded: true,
}
export const RAUK_STONE: RockPalette = {
  light: new Color('#a59e90'),
  dark: new Color('#6b645b'),
  lichens: [new Color('#c9a172'), new Color('#b5b07c')],
  lichenChance: 0.3,
  isBanded: true,
}

const UP = new Vector3(0, 1, 0)
const RADIUS_JITTER = 0.22
const ANGLE_JITTER = 0.35
const HEIGHT_JITTER = 0.12
const SHADE_JITTER = 0.08
const LICHEN_UPNESS = 0.45
const BAND_DARKNESS = 0.9
const KIT_ROCK_SINK_SHARE = 0.2
const KIT_ROCK_BANDS = 4
const BOULDER_MODELS: NatureModelName[] = ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3']
const PEBBLE_MODELS: NatureModelName[] = ['Pebble_Round_1', 'Pebble_Round_2', 'Pebble_Round_3', 'Pebble_Round_4', 'Pebble_Round_5']

function ringPoints(ring: RockRing, segmentCount: number, seed: number) {
  const twist = stableRandom(seed * 2.3) * Math.PI * 2
  return Array.from({ length: segmentCount }, (_, segment) => {
    const pointSeed = seed + segment * 17.3
    const angle = twist + ((segment + (stableRandom(pointSeed * 1.1) - 0.5) * ANGLE_JITTER) / segmentCount) * Math.PI * 2
    const radius = ring.radius * (1 + (stableRandom(pointSeed * 1.7) - 0.5) * 2 * RADIUS_JITTER)
    const height = ring.height + (stableRandom(pointSeed * 2.9) - 0.5) * 2 * HEIGHT_JITTER * ring.radius
    return new Vector3(Math.cos(angle) * radius + (ring.lean ?? 0), height, Math.sin(angle) * radius)
  })
}

function faceNormal(a: Vector3, b: Vector3, c: Vector3) {
  return b.clone().sub(a).cross(c.clone().sub(a)).normalize()
}

function faceColor(palette: RockPalette, normal: Vector3, level: number, seed: number) {
  const upness = normal.dot(UP)
  if (upness > LICHEN_UPNESS && stableRandom(seed * 3.3) < palette.lichenChance)
    return palette.lichens[Math.floor(stableRandom(seed * 4.1) * palette.lichens.length)]
  const shade = (upness + 1) / 2 + (stableRandom(seed * 5.7) - 0.5) * 2 * SHADE_JITTER
  const color = palette.dark.clone().lerp(palette.light, Math.min(1, Math.max(0, shade)))
  if (palette.isBanded && level % 2 === 1) color.multiplyScalar(BAND_DARKNESS)
  return color
}

export function craggyRock(rings: RockRing[], segmentCount: number, seed: number, palette: RockPalette) {
  const levels = rings.map((ring, level) => ringPoints(ring, segmentCount, seed + level * 101.7))
  const apex = new Vector3(rings[rings.length - 1].lean ?? 0, rings[rings.length - 1].height, 0)
  const positions: number[] = []
  const colors: number[] = []
  const addFace = (a: Vector3, b: Vector3, c: Vector3, level: number, faceSeed: number) => {
    const color = faceColor(palette, faceNormal(a, b, c), level, faceSeed)
    for (const corner of [a, b, c]) {
      positions.push(corner.x, corner.y, corner.z)
      colors.push(color.r, color.g, color.b)
    }
  }
  levels.forEach((lower, level) => {
    const upper = levels[level + 1]
    for (let segment = 0; segment < segmentCount; segment++) {
      const next = (segment + 1) % segmentCount
      const faceSeed = seed + level * 31.1 + segment * 7.7
      if (!upper) {
        addFace(lower[segment], apex, lower[next], level, faceSeed)
        continue
      }
      addFace(lower[segment], upper[segment], upper[next], level, faceSeed)
      addFace(lower[segment], upper[next], lower[next], level, faceSeed + 0.5)
    }
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function kitRock(models: NatureModelName[], width: number, height: number, seed: number, palette: RockPalette) {
  const model = models[Math.floor(stableRandom(seed * 8.3) * models.length)]
  const scale = new Vector3(width / natureHalfWidth(model), height * (1 + KIT_ROCK_SINK_SHARE), width / natureHalfWidth(model))
  const corners = natureSolidCorners(model).map((corner) => corner.multiply(scale).setY(corner.y - height * KIT_ROCK_SINK_SHARE))
  const positions: number[] = []
  const colors: number[] = []
  for (let corner = 0; corner < corners.length; corner += 3) {
    const [a, b, c] = corners.slice(corner, corner + 3)
    const color = faceColor(palette, faceNormal(a, b, c), Math.floor((a.y / height) * KIT_ROCK_BANDS), seed + corner * 7.7)
    for (const point of [a, b, c]) {
      positions.push(point.x, point.y, point.z)
      colors.push(color.r, color.g, color.b)
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

export function boulderRock(width: number, height: number, seed: number, palette: RockPalette) {
  return kitRock(BOULDER_MODELS, width, height, seed, palette)
}

export function pebbleRock(width: number, height: number, seed: number, palette: RockPalette) {
  return kitRock(PEBBLE_MODELS, width, height, seed, palette)
}

export function boulderRings(width: number, height: number): RockRing[] {
  return [
    { radius: width * 0.8, height: -height * 0.2 },
    { radius: width, height: height * 0.25 },
    { radius: width * 0.82, height: height * 0.62 },
    { radius: width * 0.42, height: height * 0.92 },
    { radius: 0, height },
  ]
}

export function pebbleRings(width: number, height: number): RockRing[] {
  return [
    { radius: width * 0.8, height: -height * 0.2 },
    { radius: width, height: height * 0.35 },
    { radius: 0, height },
  ]
}

export function slabRings(width: number, thickness: number): RockRing[] {
  return [
    { radius: width, height: -thickness * 0.5 },
    { radius: width * 0.97, height: thickness * 0.7 },
    { radius: width * 0.75, height: thickness },
    { radius: 0, height: thickness * 1.05 },
  ]
}

export function raukRings(radius: number, height: number, lean: number): RockRing[] {
  const leanAt = (share: number) => lean * height * share
  return [
    { radius: radius * 1.25, height: -0.15 },
    { radius: radius * 0.95, height: height * 0.22, lean: leanAt(0.22) },
    { radius: radius * 0.62, height: height * 0.5, lean: leanAt(0.5) },
    { radius: radius * 0.7, height: height * 0.72, lean: leanAt(0.72) },
    { radius: radius * 0.95, height: height * 0.86, lean: leanAt(0.86) },
    { radius: radius * 0.6, height: height * 0.97, lean: leanAt(0.97) },
    { radius: 0, height: height * 1.02, lean: leanAt(1) },
  ]
}

export function groundPlacement(groundPoint: Vector3, up: Vector3, seed: number, scale = 1) {
  const lean = new Quaternion().setFromUnitVectors(UP, up)
  const turn = new Quaternion().setFromAxisAngle(UP, stableRandom(seed * 6.1) * Math.PI * 2)
  return new Matrix4().compose(groundPoint, lean.multiply(turn), new Vector3(scale, scale, scale))
}

export function pocketPlacement(point: UnitPoint, seed: number, height = 0) {
  const groundPoint = surfacePoint(point, height)
  return groundPlacement(groundPoint, groundPoint.clone().normalize(), seed)
}

export function addGeometryToSoup(soup: TriangleSoup, geometry: BufferGeometry) {
  const positions = geometry.getAttribute('position')
  const colors = geometry.getAttribute('color')
  const corners = [new Vector3(), new Vector3(), new Vector3()]
  const color = new Color()
  for (let start = 0; start < positions.count; start += 3) {
    corners.forEach((corner, offset) => corner.fromBufferAttribute(positions, start + offset))
    color.fromBufferAttribute(colors, start)
    soup.addTriangle(corners[0], corners[1], corners[2], color)
  }
}

export function addPlacedGeometry(soup: TriangleSoup, point: UnitPoint, geometry: BufferGeometry, seed: number, height = 0) {
  addGeometryToSoup(soup, geometry.applyMatrix4(pocketPlacement(point, seed, height)))
}

export function addRock(soup: TriangleSoup, point: UnitPoint, rings: RockRing[], segmentCount: number, seed: number, palette: RockPalette) {
  asEntity('rock', () => addPlacedGeometry(soup, point, craggyRock(rings, segmentCount, seed, palette), seed))
}

export function addBoulder(soup: TriangleSoup, point: UnitPoint, width: number, height: number, seed: number, palette: RockPalette) {
  asEntity('rock', () => addPlacedGeometry(soup, point, boulderRock(width, height, seed, palette), seed))
}

export function addPebble(soup: TriangleSoup, point: UnitPoint, width: number, height: number, seed: number, palette: RockPalette) {
  asEntity('rock', () => addPlacedGeometry(soup, point, pebbleRock(width, height, seed, palette), seed))
}
