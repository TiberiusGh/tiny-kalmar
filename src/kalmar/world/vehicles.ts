import { asEntity } from './sceneEntities'
import { Color, Vector3 } from 'three'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { localSpace, type LocalSpace } from './propShapes'
import { frameAt } from './decor'
import { recordSolid } from './solidFootprints'
import vehicleModels from './vehicleModels.json'

export type CarStyle = 'hatchback' | 'estate' | 'taxi' | 'van'

type VehicleModelName = keyof typeof vehicleModels

interface VehicleModel {
  positions: number[]
  indices: number[]
  triangleColors: number[]
  triangleSwatches: number[]
  palette: string[]
  paintSwatch: number
}

interface SwatchRecolor {
  swatch: number
  color: Color
}

const VEHICLE_SCALE = 0.55
const CAR_MODELS: Record<CarStyle, VehicleModelName> = { hatchback: 'sedan', estate: 'suv', taxi: 'taxi', van: 'van' }
const KENNEY_WHITE_SWATCH = 22
const AMBULANCE_YELLOW = new Color('#f2d13a')
const AMBULANCE_GREEN = new Color('#2f9a54')

function swatchColors(model: VehicleModel) {
  const sums = new Map<number, { color: Color; count: number }>()
  model.triangleSwatches.forEach((swatch, triangle) => {
    const sum = sums.get(swatch) ?? { color: new Color(0, 0, 0), count: 0 }
    sum.color.add(new Color(model.palette[model.triangleColors[triangle]]))
    sum.count++
    sums.set(swatch, sum)
  })
  return new Map([...sums].map(([swatch, sum]) => [swatch, sum.color.multiplyScalar(1 / sum.count)]))
}

function recoloredSwatches(model: VehicleModel, recolors: SwatchRecolor[]) {
  const colors = swatchColors(model)
  recolors.forEach((recolor) => colors.set(recolor.swatch, recolor.color))
  return (triangle: number) => colors.get(model.triangleSwatches[triangle])!
}

function modelHalfExtents(model: VehicleModel) {
  let halfLength = 0
  let halfWidth = 0
  for (let index = 0; index < model.positions.length; index += 3) {
    halfWidth = Math.max(halfWidth, Math.abs(model.positions[index]))
    halfLength = Math.max(halfLength, Math.abs(model.positions[index + 2]))
  }
  return { halfLength: halfLength * VEHICLE_SCALE, halfWidth: halfWidth * VEHICLE_SCALE }
}

function modelCorner(model: VehicleModel, space: LocalSpace, vertex: number) {
  const [across, height, along] = model.positions.slice(vertex * 3, vertex * 3 + 3).map((value) => value * VEHICLE_SCALE)
  return space.position(along, across, height)
}

function addVehicleModel(structure: TriangleSoup, space: LocalSpace, model: VehicleModel, recolors: SwatchRecolor[]) {
  const colorOf = recoloredSwatches(model, recolors)
  const corners: Vector3[] = []
  for (let vertex = 0; vertex < model.positions.length / 3; vertex++) corners.push(modelCorner(model, space, vertex))
  for (let triangle = 0; triangle < model.triangleColors.length; triangle++) {
    const [a, b, c] = model.indices.slice(triangle * 3, triangle * 3 + 3)
    structure.addTriangle(corners[a], corners[b], corners[c], colorOf(triangle))
  }
}

function addVehicle(structure: TriangleSoup, kind: string, point: UnitPoint, headingDegrees: number, model: VehicleModel, recolors: SwatchRecolor[]) {
  asEntity(kind, () => {
    const { halfLength, halfWidth } = modelHalfExtents(model)
    recordSolid(kind, frameAt(point, halfLength, halfWidth, headingDegrees))
    addVehicleModel(structure, localSpace(point, headingDegrees), model, recolors)
  })
}

function paintRecolors(model: VehicleModel, style: CarStyle, bodyColor: Color): SwatchRecolor[] {
  if (style === 'taxi') return []
  return [{ swatch: model.paintSwatch, color: bodyColor }]
}

export function addCar(structure: TriangleSoup, point: UnitPoint, headingDegrees: number, bodyColor: Color, style: CarStyle = 'hatchback') {
  const model: VehicleModel = vehicleModels[CAR_MODELS[style]]
  addVehicle(structure, 'car', point, headingDegrees, model, paintRecolors(model, style, bodyColor))
}

export function addAmbulance(structure: TriangleSoup, point: UnitPoint, headingDegrees: number) {
  const model: VehicleModel = vehicleModels.ambulance
  addVehicle(structure, 'ambulance', point, headingDegrees, model, [
    { swatch: KENNEY_WHITE_SWATCH, color: AMBULANCE_YELLOW },
    { swatch: model.paintSwatch, color: AMBULANCE_GREEN },
  ])
}
