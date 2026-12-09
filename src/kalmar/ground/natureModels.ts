import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import natureData from './natureModels.json'
import { darker, lighter } from './treeParts'

export type NatureModelName = keyof typeof natureData.models

interface SolidPart {
  vertices: number[]
  indices: number[]
  triangleColors: number[]
  palette: string[]
}

interface CardSet {
  texture: string
  vertices: number[]
  uvs: number[]
  indices: number[]
}

interface NatureModel {
  solid: SolidPart | null
  cards: CardSet[]
}

const models = natureData.models as Record<NatureModelName, NatureModel>
const KEEPS_OWN_COLORS = ['Flowers']
const LIGHT_CARD_AMOUNT = 0.18
const DARK_CARD_FACTOR = 0.82
const CORNERS_PER_CARD = 6
const TRUNK_SHARE_OF_HEIGHT = 0.5
const TRUNK_RADIUS_SHARE = 0.06

function isTrunkTriangle(solid: SolidPart, triangle: number) {
  return solid.indices.slice(triangle * 3, triangle * 3 + 3).every((vertex) => {
    const [x, y, z] = solid.vertices.slice(vertex * 3, vertex * 3 + 3)
    return y <= TRUNK_SHARE_OF_HEIGHT && Math.hypot(x, z) <= TRUNK_RADIUS_SHARE
  })
}

function solidGeometry(solid: SolidPart, height: number, keepsTriangle: (triangle: number) => boolean) {
  const positions: number[] = []
  const colors: number[] = []
  const palette = solid.palette.map((hex) => new Color(hex))
  solid.indices.forEach((vertex, corner) => {
    const triangle = Math.floor(corner / 3)
    if (!keepsTriangle(triangle)) return
    positions.push(...solid.vertices.slice(vertex * 3, vertex * 3 + 3).map((value) => value * height))
    colors.push(...palette[solid.triangleColors[triangle]].toArray())
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function cardCentre(cards: CardSet) {
  const centre = new Vector3()
  for (let index = 0; index < cards.vertices.length; index += 3) centre.add(new Vector3().fromArray(cards.vertices, index))
  return centre.multiplyScalar(3 / cards.vertices.length)
}

function cardShades(cards: CardSet, leafColor: Color) {
  if (KEEPS_OWN_COLORS.includes(cards.texture)) return [new Color(1, 1, 1)]
  return [lighter(leafColor, LIGHT_CARD_AMOUNT), leafColor, darker(leafColor, DARK_CARD_FACTOR)]
}

function cardGeometry(cards: CardSet, height: number, leafColor: Color) {
  const centre = cardCentre(cards)
  const shades = cardShades(cards, leafColor)
  const positions: number[] = []
  const normals: number[] = []
  const uvs: number[] = []
  const colors: number[] = []
  cards.indices.forEach((vertex, corner) => {
    const point = new Vector3().fromArray(cards.vertices, vertex * 3)
    positions.push(...point.clone().multiplyScalar(height).toArray())
    normals.push(...point.sub(centre).normalize().toArray())
    uvs.push(cards.uvs[vertex * 2], cards.uvs[vertex * 2 + 1])
    colors.push(...shades[Math.floor(corner / CORNERS_PER_CARD) % shades.length].toArray())
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.userData.leafTexture = cards.texture
  return geometry
}

function solidOf(name: NatureModelName) {
  const solid = models[name].solid
  if (!solid) throw new Error(`${name} has no solid part`)
  return solid
}

export function natureTrunk(name: NatureModelName, height: number) {
  const solid = solidOf(name)
  return solidGeometry(solid, height, (triangle) => isTrunkTriangle(solid, triangle))
}

function natureBranches(name: NatureModelName, height: number) {
  const solid = models[name].solid
  if (!solid) return []
  const branches = solidGeometry(solid, height, (triangle) => !isTrunkTriangle(solid, triangle))
  branches.userData.isWood = true
  return [branches]
}

export function natureCrowns(name: NatureModelName, height: number, leafColor: Color) {
  return [...natureBranches(name, height), ...models[name].cards.map((cards) => cardGeometry(cards, height, leafColor))]
}

export function natureGrassClump(height: number) {
  const cards = models.Grass_Common_Short.cards[0]
  const positions: number[] = []
  const uvs: number[] = []
  for (const vertex of cards.indices) {
    const point = new Vector3().fromArray(cards.vertices, vertex * 3)
    positions.push(...point.clone().multiplyScalar(height).toArray())
    uvs.push(0.5, point.y)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.computeVertexNormals()
  return geometry
}

export function natureSolid(name: NatureModelName, height: number) {
  return solidGeometry(solidOf(name), height, () => true)
}

export function natureSolidCorners(name: NatureModelName) {
  const solid = solidOf(name)
  return solid.indices.map((vertex) => new Vector3().fromArray(solid.vertices, vertex * 3))
}

export function natureHalfWidth(name: NatureModelName) {
  const solid = solidOf(name)
  let halfWidth = 0
  for (let index = 0; index < solid.vertices.length; index += 3) halfWidth = Math.max(halfWidth, Math.hypot(solid.vertices[index], solid.vertices[index + 2]))
  return halfWidth
}
