import { writeFileSync } from 'node:fs'
import { NodeIO, type Document, type Material, type Primitive, type Texture } from '@gltf-transform/core'
import { ALL_EXTENSIONS, type PBRSpecularGlossiness } from '@gltf-transform/extensions'
import { MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { Color, Matrix4, Vector3 } from 'three'

const SOURCE_DIRECTORY = 'assets/packs/sketchfab'
const OUTPUT_FILE = 'src/kalmar/world/propModels.json'
const POSITION_PRECISION = 1000
const WELD_PRECISION = 10000
const SIMPLIFY_ERROR = 0.01
const COLORS_PER_MATERIAL = 3
const KMEANS_ROUNDS = 12
const SEAT_SEARCH_RANGE = { lowest: 0.25, highest: 1 }
const SEAT_HEIGHT_BINS = 40
const FLAT_FACING = 0.9

interface PropSource {
  name: string
  folder: string
  nodes?: string[]
  frontRotationDegrees: number
  hasSeat: boolean
  triangleBudget: number
}

interface PropModel {
  vertices: number[]
  indices: number[]
  triangleColors: number[]
  palette: string[]
  seatHeight: number | null
}

interface Sample {
  color: Color
  weight: number
}

const sources: PropSource[] = [
  { name: 'benchClassic', folder: 'bench-classic-berkgedik', frontRotationDegrees: 90, hasSeat: true, triangleBudget: 3000 },
  { name: 'benchCastIron', folder: 'bench-spark', nodes: ['Object_2'], frontRotationDegrees: 90, hasSeat: true, triangleBudget: 3000 },
  { name: 'benchLog', folder: 'bench-wooden-randombug', frontRotationDegrees: 90, hasSeat: true, triangleBudget: 3000 },
  { name: 'benchDouble', folder: 'bench-park-rbg', frontRotationDegrees: 90, hasSeat: true, triangleBudget: 3000 },
  { name: 'picnicTable', folder: 'picnic-table-flanagan', frontRotationDegrees: 90, hasSeat: false, triangleBudget: 800 },
  { name: 'picnicTableWeathered', folder: 'bench-and-chair-adventurer', frontRotationDegrees: 90, hasSeat: false, triangleBudget: 800 },
  { name: 'boatDinghy', folder: 'boat-djmaesen', frontRotationDegrees: 0, hasSeat: false, triangleBudget: 800 },
  { name: 'boatWooden', folder: 'boat-wooden-zexo', frontRotationDegrees: 0, hasSeat: false, triangleBudget: 800 },
  { name: 'boatRowing', folder: 'rowing-boat-jjwest', frontRotationDegrees: 0, hasSeat: false, triangleBudget: 800 },
]

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)

interface DecodedImage {
  pixels: Buffer
  width: number
  height: number
}

async function decode(texture: Texture): Promise<DecodedImage> {
  const { data, info } = await sharp(Buffer.from(texture.getImage()!)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { pixels: data, width: info.width, height: info.height }
}

export function colorTextureOf(material: Material) {
  const specularGlossiness = material.getExtension<PBRSpecularGlossiness>('KHR_materials_pbrSpecularGlossiness')
  return material.getBaseColorTexture() ?? specularGlossiness?.getDiffuseTexture() ?? null
}

function colorFactorOf(material: Material) {
  const specularGlossiness = material.getExtension<PBRSpecularGlossiness>('KHR_materials_pbrSpecularGlossiness')
  const factor = specularGlossiness?.getDiffuseFactor() ?? material.getBaseColorFactor()
  return new Color().setRGB(factor[0], factor[1], factor[2])
}

function wrapped(value: number) {
  return value - Math.floor(value)
}

function sampleAt(image: DecodedImage, u: number, v: number) {
  const x = Math.min(image.width - 1, Math.floor(wrapped(u) * image.width))
  const y = Math.min(image.height - 1, Math.floor(wrapped(v) * image.height))
  const offset = (y * image.width + x) * 4
  return new Color().setRGB(image.pixels[offset] / 255, image.pixels[offset + 1] / 255, image.pixels[offset + 2] / 255)
}

function distanceSquared(first: Color, second: Color) {
  return (first.r - second.r) ** 2 + (first.g - second.g) ** 2 + (first.b - second.b) ** 2
}

function nearestIndex(centres: Color[], color: Color) {
  return centres.reduce((best, centre, index) => (distanceSquared(centre, color) < distanceSquared(centres[best], color) ? index : best), 0)
}

function luminance(color: Color) {
  return 0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b
}

function clusterCentres(samples: Sample[]) {
  const sorted = [...samples].sort((first, second) => luminance(first.color) - luminance(second.color))
  const count = Math.min(COLORS_PER_MATERIAL, sorted.length)
  let centres = Array.from({ length: count }, (_, index) => sorted[Math.floor(((index + 0.5) / count) * sorted.length)].color.clone())
  for (let round = 0; round < KMEANS_ROUNDS; round++) {
    const sums = centres.map(() => ({ color: new Color(0, 0, 0), weight: 0 }))
    for (const sample of samples) {
      const sum = sums[nearestIndex(centres, sample.color)]
      sum.color.add(sample.color.clone().multiplyScalar(sample.weight))
      sum.weight += sample.weight
    }
    centres = sums.map((sum, index) => (sum.weight > 0 ? sum.color.multiplyScalar(1 / sum.weight) : centres[index]))
  }
  return centres
}

export interface RawTriangle {
  corners: [Vector3, Vector3, Vector3]
  material: Material
  color: Color
}

async function primitiveTriangles(primitive: Primitive, worldMatrix: Matrix4, images: Map<Texture, DecodedImage>): Promise<RawTriangle[]> {
  const material = primitive.getMaterial()!
  const texture = colorTextureOf(material)
  if (texture && !images.has(texture)) images.set(texture, await decode(texture))
  const image = texture ? images.get(texture)! : null
  const factor = colorFactorOf(material)
  const positions = primitive.getAttribute('POSITION')!
  const uvs = primitive.getAttribute('TEXCOORD_0')
  const indexArray = primitive.getIndices()?.getArray() ?? Array.from({ length: positions.getCount() }, (_, index) => index)
  const triangles: RawTriangle[] = []
  for (let start = 0; start < indexArray.length; start += 3) {
    const vertices = [indexArray[start], indexArray[start + 1], indexArray[start + 2]]
    const corners = vertices.map((vertex) => new Vector3().fromArray(positions.getElement(vertex, [0, 0, 0])).applyMatrix4(worldMatrix)) as [
      Vector3,
      Vector3,
      Vector3,
    ]
    const uv = uvs
      ? vertices.map((vertex) => uvs.getElement(vertex, [0, 0])).reduce((sum, value) => [sum[0] + value[0] / 3, sum[1] + value[1] / 3], [0, 0])
      : [0, 0]
    const color = (image ? sampleAt(image, uv[0], uv[1]) : new Color(1, 1, 1)).multiply(factor)
    triangles.push({ corners, material, color })
  }
  return triangles
}

export async function documentTriangles(document: Document, nodeNames?: string[]) {
  const images = new Map<Texture, DecodedImage>()
  const triangles: RawTriangle[] = []
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh()
    if (!mesh || (nodeNames && !nodeNames.includes(node.getName()))) continue
    const worldMatrix = new Matrix4().fromArray(node.getWorldMatrix())
    for (const primitive of mesh.listPrimitives()) triangles.push(...(await primitiveTriangles(primitive, worldMatrix, images)))
  }
  return triangles
}

export function area(corners: Vector3[]) {
  return corners[1].clone().sub(corners[0]).cross(corners[2].clone().sub(corners[0])).length() / 2
}

function normalised(triangles: RawTriangle[], frontRotationDegrees: number) {
  const rotation = new Matrix4().makeRotationY((frontRotationDegrees * Math.PI) / 180)
  triangles.forEach((triangle) => triangle.corners.forEach((corner) => corner.applyMatrix4(rotation)))
  const all = triangles.flatMap((triangle) => triangle.corners)
  const minimum = all.reduce((low, corner) => low.min(corner), new Vector3(Infinity, Infinity, Infinity))
  const maximum = all.reduce((high, corner) => high.max(corner), new Vector3(-Infinity, -Infinity, -Infinity))
  const offset = new Vector3((minimum.x + maximum.x) / 2, minimum.y, (minimum.z + maximum.z) / 2)
  all.forEach((corner) => corner.sub(offset))
  return maximum.y - minimum.y
}

function seatHeightOf(triangles: RawTriangle[], height: number) {
  const bins = new Array(SEAT_HEIGHT_BINS).fill(0)
  for (const triangle of triangles) {
    const normal = triangle.corners[1].clone().sub(triangle.corners[0]).cross(triangle.corners[2].clone().sub(triangle.corners[0])).normalize()
    if (Math.abs(normal.y) < FLAT_FACING) continue
    const fraction = (triangle.corners[0].y + triangle.corners[1].y + triangle.corners[2].y) / 3 / height
    if (fraction < SEAT_SEARCH_RANGE.lowest || fraction > SEAT_SEARCH_RANGE.highest) continue
    bins[Math.min(SEAT_HEIGHT_BINS - 1, Math.floor(fraction * SEAT_HEIGHT_BINS))] += area(triangle.corners)
  }
  const fullest = bins.indexOf(Math.max(...bins))
  return ((fullest + 0.5) / SEAT_HEIGHT_BINS) * height
}

export function quantisedColors(triangles: RawTriangle[]) {
  const byMaterial = new Map<Material, RawTriangle[]>()
  triangles.forEach((triangle) => byMaterial.set(triangle.material, [...(byMaterial.get(triangle.material) ?? []), triangle]))
  const palette: string[] = []
  const triangleColors = new Map<RawTriangle, number>()
  for (const materialTriangles of byMaterial.values()) {
    const centres = clusterCentres(materialTriangles.map((triangle) => ({ color: triangle.color, weight: area(triangle.corners) })))
    const paletteIndices = centres.map((centre) => {
      const hex = `#${centre.getHexString()}`
      if (!palette.includes(hex)) palette.push(hex)
      return palette.indexOf(hex)
    })
    materialTriangles.forEach((triangle) => triangleColors.set(triangle, paletteIndices[nearestIndex(centres, triangle.color)]))
  }
  return { palette, colorOf: (triangle: RawTriangle) => triangleColors.get(triangle)! }
}

export function weldedVertices(triangles: RawTriangle[]) {
  const vertexByKey = new Map<string, number>()
  const vertices: number[] = []
  const cornerIndices = triangles.map((triangle) =>
    triangle.corners.map((corner) => {
      const key = corner
        .toArray()
        .map((value) => Math.round(value * WELD_PRECISION))
        .join(',')
      if (!vertexByKey.has(key)) {
        vertexByKey.set(key, vertices.length / 3)
        vertices.push(corner.x, corner.y, corner.z)
      }
      return vertexByKey.get(key)!
    }),
  )
  return { vertices: new Float32Array(vertices), cornerIndices }
}

export function simplifiedIndices(cornerIndices: number[][], vertices: Float32Array, targetTriangles: number, maximumError = SIMPLIFY_ERROR) {
  const indices = new Uint32Array(cornerIndices.flat())
  if (targetTriangles >= cornerIndices.length) return Array.from(indices)
  const [simplified] = MeshoptSimplifier.simplify(indices, vertices, 3, targetTriangles * 3, maximumError)
  return Array.from(simplified)
}

export function centroidOf(vertices: Float32Array, corners: number[]) {
  return corners
    .reduce((sum, corner) => sum.add(new Vector3(vertices[corner * 3], vertices[corner * 3 + 1], vertices[corner * 3 + 2])), new Vector3())
    .multiplyScalar(1 / 3)
}

export function nearestOriginalColor(centroid: Vector3, originals: { centroid: Vector3; color: number }[]) {
  return originals.reduce((best, original) => (original.centroid.distanceToSquared(centroid) < best.centroid.distanceToSquared(centroid) ? original : best))
    .color
}

export function rounded(value: number) {
  return Math.round(value * POSITION_PRECISION) / POSITION_PRECISION
}

async function propModel(source: PropSource): Promise<PropModel> {
  const document = await io.read(`${SOURCE_DIRECTORY}/${source.folder}/scene.gltf`)
  const triangles = (await documentTriangles(document, source.nodes)).filter((triangle) => area(triangle.corners) > 0)
  const height = normalised(triangles, source.frontRotationDegrees)
  const { palette, colorOf } = quantisedColors(triangles)
  const scale = 1 / height
  const { vertices, cornerIndices } = weldedVertices(triangles)
  const originals = cornerIndices.map((corners, triangle) => ({ centroid: centroidOf(vertices, corners), color: colorOf(triangles[triangle]) }))
  const indices = simplifiedIndices(cornerIndices, vertices, source.triangleBudget)
  const triangleColors: number[] = []
  for (let corner = 0; corner < indices.length; corner += 3)
    triangleColors.push(nearestOriginalColor(centroidOf(vertices, indices.slice(corner, corner + 3)), originals))
  return {
    vertices: Array.from(vertices, (value) => rounded(value * scale)),
    indices,
    triangleColors,
    palette,
    seatHeight: source.hasSeat ? rounded(seatHeightOf(triangles, height) * scale) : null,
  }
}

async function buildPropModels() {
  const models: Record<string, PropModel> = {}
  await MeshoptSimplifier.ready
  for (const source of sources) {
    models[source.name] = await propModel(source)
    console.log(
      source.name,
      models[source.name].triangleColors.length,
      'triangles, seat',
      models[source.name].seatHeight,
      models[source.name].palette.join(' '),
    )
  }
  writeFileSync(OUTPUT_FILE, JSON.stringify(models))
}

if (import.meta.main) await buildPropModels()
