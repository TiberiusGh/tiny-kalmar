import { mkdirSync, writeFileSync } from 'node:fs'
import { NodeIO, type Document, type Material, type Texture } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { Matrix4, Vector3 } from 'three'
import {
  area,
  centroidOf,
  colorTextureOf,
  documentTriangles,
  nearestOriginalColor,
  quantisedColors,
  rounded,
  simplifiedIndices,
  weldedVertices,
  type RawTriangle,
} from './build-prop-models.ts'

const SOURCE_DIRECTORY = 'assets/packs/nature-megakit/glTF'
const OUTPUT_FILE = 'src/kalmar/ground/natureModels.json'
const TEXTURE_DIRECTORY = 'public/nature'
const TEXTURE_SIZE = 512
const UV_PRECISION = 10000
const CARD_MATERIAL_PATTERN = /Leaves|Leaf|Flowers|Grass/
const OPAQUE_ALPHA = 128
const BASE_SLICE_SHARE = 0.03
const KEEPS_OWN_COLORS = ['Flowers']
const WHITENED_LEAF_LEVEL = 225

interface NatureSource {
  name: string
  solidTriangleBudget: number
  cardTriangleBudget?: number
  simplifyError?: number
}

interface CardSet {
  texture: string
  vertices: number[]
  uvs: number[]
  indices: number[]
}

interface NatureModel {
  solid: { vertices: number[]; indices: number[]; triangleColors: number[]; palette: string[] } | null
  cards: CardSet[]
}

const TREE_BARK_BUDGET = 350
const ROCK_BUDGET = 140
const PEBBLE_BUDGET = 24
const ROCK_SIMPLIFY_ERROR = 0.08
const MUSHROOM_BUDGET = 260
const SMALL_PLANT_CARD_BUDGET = 160
const FLOWER_CARD_BUDGET = 90
const GRASS_CLUMP_BUDGET = 60
const TRIANGLES_PER_CARD = 2
const sources: NatureSource[] = [
  ...[1, 2, 3, 4, 5].map((index) => ({ name: `CommonTree_${index}`, solidTriangleBudget: TREE_BARK_BUDGET })),
  ...[1, 2, 3, 4, 5].map((index) => ({ name: `Pine_${index}`, solidTriangleBudget: TREE_BARK_BUDGET })),
  ...[1, 2, 3].map((index) => ({ name: `TwistedTree_${index}`, solidTriangleBudget: TREE_BARK_BUDGET })),
  { name: 'Bush_Common', solidTriangleBudget: 0 },
  { name: 'Bush_Common_Flowers', solidTriangleBudget: 0 },
  ...[1, 2, 3].map((index) => ({ name: `Rock_Medium_${index}`, solidTriangleBudget: ROCK_BUDGET, simplifyError: ROCK_SIMPLIFY_ERROR })),
  ...[1, 2, 3, 4, 5].map((index) => ({ name: `Pebble_Round_${index}`, solidTriangleBudget: PEBBLE_BUDGET, simplifyError: ROCK_SIMPLIFY_ERROR })),
  { name: 'Mushroom_Common', solidTriangleBudget: MUSHROOM_BUDGET },
  { name: 'Fern_1', solidTriangleBudget: 0, cardTriangleBudget: SMALL_PLANT_CARD_BUDGET },
  { name: 'Plant_1', solidTriangleBudget: 0 },
  { name: 'Plant_7', solidTriangleBudget: 0 },
  { name: 'Clover_1', solidTriangleBudget: 0, cardTriangleBudget: FLOWER_CARD_BUDGET },
  { name: 'Flower_3_Group', solidTriangleBudget: 0, cardTriangleBudget: FLOWER_CARD_BUDGET },
  { name: 'Flower_4_Group', solidTriangleBudget: 0, cardTriangleBudget: FLOWER_CARD_BUDGET },
  { name: 'Grass_Common_Short', solidTriangleBudget: 0, cardTriangleBudget: GRASS_CLUMP_BUDGET },
]

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
const textureColors = new Map<string, string>()

function isCardMaterial(material: Material) {
  return CARD_MATERIAL_PATTERN.test(material.getName())
}

function textureName(texture: Texture) {
  return texture
    .getURI()
    .split('/')
    .pop()!
    .replace(/\.[a-z]+$/i, '')
}

async function opaqueMeanColor(image: Uint8Array) {
  const { data } = await sharp(Buffer.from(image)).resize(64, 64).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const sum = [0, 0, 0]
  let count = 0
  for (let offset = 0; offset < data.length; offset += 4) {
    if (data[offset + 3] < OPAQUE_ALPHA) continue
    for (let channel = 0; channel < 3; channel++) sum[channel] += data[offset + channel]
    count++
  }
  return `#${sum
    .map((total) =>
      Math.round(total / Math.max(1, count))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

async function whitenedLeaves(image: Uint8Array) {
  const { data, info } = await sharp(Buffer.from(image)).resize(TEXTURE_SIZE, TEXTURE_SIZE).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let luminanceSum = 0
  let opaqueCount = 0
  for (let offset = 0; offset < data.length; offset += 4) {
    if (data[offset + 3] < OPAQUE_ALPHA) continue
    luminanceSum += 0.2126 * data[offset] + 0.7152 * data[offset + 1] + 0.0722 * data[offset + 2]
    opaqueCount++
  }
  const meanLuminance = luminanceSum / Math.max(1, opaqueCount)
  for (let offset = 0; offset < data.length; offset += 4) {
    const luminance = 0.2126 * data[offset] + 0.7152 * data[offset + 1] + 0.0722 * data[offset + 2]
    const shade = Math.min(255, Math.round((luminance / meanLuminance) * WHITENED_LEAF_LEVEL))
    data[offset] = data[offset + 1] = data[offset + 2] = shade
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
}

async function writeTexture(texture: Texture) {
  const name = textureName(texture)
  if (textureColors.has(name)) return name
  textureColors.set(name, await opaqueMeanColor(texture.getImage()!))
  const output = `${TEXTURE_DIRECTORY}/${name}.png`
  if (KEEPS_OWN_COLORS.includes(name)) await sharp(Buffer.from(texture.getImage()!)).resize(TEXTURE_SIZE, TEXTURE_SIZE).png().toFile(output)
  else await (await whitenedLeaves(texture.getImage()!)).png().toFile(output)
  return name
}

async function rawCardSets(document: Document) {
  const sets = new Map<string, { positions: Vector3[]; uvs: number[]; indices: number[] }>()
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh()
    if (!mesh) continue
    const worldMatrix = new Matrix4().fromArray(node.getWorldMatrix())
    for (const primitive of mesh.listPrimitives()) {
      const material = primitive.getMaterial()!
      const texture = colorTextureOf(material)
      if (!isCardMaterial(material) || !texture) continue
      const name = await writeTexture(texture)
      const set = sets.get(name) ?? { positions: [], uvs: [], indices: [] }
      const positions = primitive.getAttribute('POSITION')!
      const uvs = primitive.getAttribute('TEXCOORD_0')!
      const firstVertex = set.positions.length
      for (let vertex = 0; vertex < positions.getCount(); vertex++) {
        set.positions.push(new Vector3().fromArray(positions.getElement(vertex, [0, 0, 0])).applyMatrix4(worldMatrix))
        set.uvs.push(...uvs.getElement(vertex, [0, 0]))
      }
      set.indices.push(...Array.from(primitive.getIndices()!.getArray()!, (index) => index + firstVertex))
      sets.set(name, set)
    }
  }
  return sets
}

function baseCentre(points: Vector3[], minimum: Vector3, maximum: Vector3) {
  const baseHeight = minimum.y + (maximum.y - minimum.y) * BASE_SLICE_SHARE
  const base = points.filter((point) => point.y <= baseHeight)
  return base.reduce((sum, point) => sum.add(point), new Vector3()).multiplyScalar(1 / base.length)
}

function normalisingTransform(points: Vector3[], groundedPoints: Vector3[]) {
  const minimum = points.reduce((low, point) => low.min(point), new Vector3(Infinity, Infinity, Infinity))
  const maximum = points.reduce((high, point) => high.max(point), new Vector3(-Infinity, -Infinity, -Infinity))
  const base =
    groundedPoints.length > 0 ? baseCentre(groundedPoints, minimum, maximum) : new Vector3((minimum.x + maximum.x) / 2, 0, (minimum.z + maximum.z) / 2)
  const offset = new Vector3(base.x, minimum.y, base.z)
  const scale = 1 / (maximum.y - minimum.y)
  return (point: Vector3) => point.clone().sub(offset).multiplyScalar(scale)
}

function solidPart(triangles: RawTriangle[], budget: number, simplifyError: number | undefined): NatureModel['solid'] {
  if (triangles.length === 0 || budget === 0) return null
  const { palette, colorOf } = quantisedColors(triangles)
  const { vertices, cornerIndices } = weldedVertices(triangles)
  const originals = cornerIndices.map((corners, triangle) => ({ centroid: centroidOf(vertices, corners), color: colorOf(triangles[triangle]) }))
  const indices = simplifiedIndices(cornerIndices, vertices, budget, simplifyError)
  const triangleColors: number[] = []
  for (let corner = 0; corner < indices.length; corner += 3)
    triangleColors.push(nearestOriginalColor(centroidOf(vertices, indices.slice(corner, corner + 3)), originals))
  return { vertices: Array.from(vertices, rounded), indices, triangleColors, palette }
}

function thinnedCardIndices(indices: number[], keepShare: number) {
  if (keepShare >= 1) return indices
  const kept: number[] = []
  const cardCount = indices.length / 3 / TRIANGLES_PER_CARD
  for (let card = 0; card < cardCount; card++) {
    if (Math.floor((card + 1) * keepShare) === Math.floor(card * keepShare)) continue
    kept.push(...indices.slice(card * 3 * TRIANGLES_PER_CARD, (card + 1) * 3 * TRIANGLES_PER_CARD))
  }
  return kept
}

async function natureModel(source: NatureSource): Promise<NatureModel> {
  const document = await io.read(`${SOURCE_DIRECTORY}/${source.name}.gltf`)
  const allTriangles = (await documentTriangles(document)).filter((triangle) => area(triangle.corners) > 0)
  const solidTriangles = allTriangles.filter((triangle) => !isCardMaterial(triangle.material))
  const cardSets = await rawCardSets(document)
  const normalise = normalisingTransform(
    [...allTriangles.flatMap((triangle) => triangle.corners), ...[...cardSets.values()].flatMap((set) => set.positions)],
    solidTriangles.flatMap((triangle) => triangle.corners),
  )
  solidTriangles.forEach((triangle) => triangle.corners.forEach((corner, index) => (triangle.corners[index] = normalise(corner))))
  const cardTriangles = [...cardSets.values()].reduce((sum, set) => sum + set.indices.length / 3, 0)
  const keepShare = source.cardTriangleBudget === undefined ? 1 : source.cardTriangleBudget / cardTriangles
  const cards = [...cardSets].map(([texture, set]) => ({
    texture,
    vertices: set.positions.flatMap((position) => normalise(position).toArray().map(rounded)),
    uvs: set.uvs.map((value) => Math.round(value * UV_PRECISION) / UV_PRECISION),
    indices: thinnedCardIndices(set.indices, keepShare),
  }))
  return { solid: solidPart(solidTriangles, source.solidTriangleBudget, source.simplifyError), cards }
}

async function buildNatureModels() {
  await MeshoptSimplifier.ready
  mkdirSync(TEXTURE_DIRECTORY, { recursive: true })
  const models: Record<string, NatureModel> = {}
  for (const source of sources) {
    models[source.name] = await natureModel(source)
    const cardTriangles = models[source.name].cards.reduce((sum, set) => sum + set.indices.length / 3, 0)
    console.log(
      source.name,
      'bark',
      (models[source.name].solid?.indices.length ?? 0) / 3,
      'cards',
      cardTriangles,
      models[source.name].cards.map((set) => set.texture).join(','),
    )
  }
  writeFileSync(OUTPUT_FILE, JSON.stringify({ models, textureColors: Object.fromEntries(textureColors) }))
}

await buildNatureModels()
