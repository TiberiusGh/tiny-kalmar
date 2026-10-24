import { writeFileSync } from 'node:fs'
import { NodeIO, type Document, type Primitive, type Texture } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import sharp from 'sharp'
import { Matrix4, Vector3 } from 'three'

const SOURCE_DIRECTORY = 'assets/packs/car-kit/Models/GLB format'
const OUTPUT_FILE = 'src/kalmar/world/vehicleModels.json'
const MODEL_NAMES = ['sedan', 'suv', 'taxi', 'van', 'ambulance']
const POSITION_PRECISION = 1000
const SWATCH_COLUMNS = 8
const SWATCH_ROWS = 4
const MINIMUM_PAINT_SATURATION = 0.3

interface DecodedImage {
  pixels: Buffer
  width: number
  height: number
}

interface VehicleModel {
  positions: number[]
  indices: number[]
  triangleColors: number[]
  triangleSwatches: number[]
  palette: string[]
  paintSwatch: number
}

interface SwatchUsage {
  area: number
  saturation: number
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)

async function decodeTexture(texture: Texture): Promise<DecodedImage> {
  const { data, info } = await sharp(Buffer.from(texture.getImage()!)).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  return { pixels: data, width: info.width, height: info.height }
}

function hexAt(image: DecodedImage, u: number, v: number) {
  const x = Math.min(image.width - 1, Math.max(0, Math.floor(u * image.width)))
  const y = Math.min(image.height - 1, Math.max(0, Math.floor(v * image.height)))
  const offset = (y * image.width + x) * 4
  return '#' + [0, 1, 2].map((channel) => image.pixels[offset + channel].toString(16).padStart(2, '0')).join('')
}

function swatchAt(u: number, v: number) {
  const column = Math.min(SWATCH_COLUMNS - 1, Math.floor(u * SWATCH_COLUMNS))
  const row = Math.min(SWATCH_ROWS - 1, Math.floor(v * SWATCH_ROWS))
  return row * SWATCH_COLUMNS + column
}

function saturationOf(hex: string) {
  const channels = [1, 3, 5].map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
  const brightest = Math.max(...channels)
  return brightest === 0 ? 0 : (brightest - Math.min(...channels)) / brightest
}

function largestPaintedSwatch(usage: Map<number, SwatchUsage>) {
  const painted = [...usage].filter(([, swatch]) => swatch.saturation / swatch.area > MINIMUM_PAINT_SATURATION)
  return painted.reduce((best, candidate) => (candidate[1].area > best[1].area ? candidate : best))[0]
}

function triangleArea(a: Vector3, b: Vector3, c: Vector3) {
  return b.clone().sub(a).cross(c.clone().sub(a)).length() / 2
}

function rounded(value: number) {
  return Math.round(value * POSITION_PRECISION) / POSITION_PRECISION
}

function appendPrimitive(model: VehicleModel, usage: Map<number, SwatchUsage>, primitive: Primitive, worldMatrix: Matrix4, image: DecodedImage) {
  const positions = primitive.getAttribute('POSITION')!
  const uvs = primitive.getAttribute('TEXCOORD_0')!
  const indices = primitive.getIndices()!.getArray()!
  const firstVertex = model.positions.length / 3
  const corners: Vector3[] = []
  for (let index = 0; index < positions.getCount(); index++) {
    const corner = new Vector3().fromArray(positions.getElement(index, [0, 0, 0])).applyMatrix4(worldMatrix)
    corners.push(corner)
    model.positions.push(rounded(corner.x), rounded(corner.y), rounded(corner.z))
  }
  for (let start = 0; start < indices.length; start += 3) {
    const triangle = [indices[start], indices[start + 1], indices[start + 2]]
    const uv = triangle.map((vertex) => uvs.getElement(vertex, [0, 0])).reduce((sum, value) => [sum[0] + value[0] / 3, sum[1] + value[1] / 3], [0, 0])
    const hex = hexAt(image, uv[0], uv[1])
    if (!model.palette.includes(hex)) model.palette.push(hex)
    const swatch = swatchAt(uv[0], uv[1])
    const area = triangleArea(corners[triangle[0]], corners[triangle[1]], corners[triangle[2]])
    const swatchUsage = usage.get(swatch) ?? { area: 0, saturation: 0 }
    usage.set(swatch, { area: swatchUsage.area + area, saturation: swatchUsage.saturation + area * saturationOf(hex) })
    model.indices.push(...triangle.map((vertex) => vertex + firstVertex))
    model.triangleColors.push(model.palette.indexOf(hex))
    model.triangleSwatches.push(swatch)
  }
}

async function vehicleModel(document: Document): Promise<VehicleModel> {
  const model: VehicleModel = { positions: [], indices: [], triangleColors: [], triangleSwatches: [], palette: [], paintSwatch: 0 }
  const usage = new Map<number, SwatchUsage>()
  const image = await decodeTexture(document.getRoot().listTextures()[0])
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh()
    if (!mesh) continue
    const worldMatrix = new Matrix4().fromArray(node.getWorldMatrix())
    mesh.listPrimitives().forEach((primitive) => appendPrimitive(model, usage, primitive, worldMatrix, image))
  }
  model.paintSwatch = largestPaintedSwatch(usage)
  return model
}

async function buildVehicleModels() {
  const models: Record<string, VehicleModel> = {}
  for (const name of MODEL_NAMES) {
    models[name] = await vehicleModel(await io.read(`${SOURCE_DIRECTORY}/${name}.glb`))
    console.log(name, models[name].triangleColors.length, 'triangles, paint swatch', models[name].paintSwatch)
  }
  writeFileSync(OUTPUT_FILE, JSON.stringify(models))
}

await buildVehicleModels()
