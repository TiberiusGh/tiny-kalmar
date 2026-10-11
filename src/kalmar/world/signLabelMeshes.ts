import { CanvasTexture, DoubleSide, Group, Matrix4, Mesh, PlaneGeometry, SRGBColorSpace, Vector3 } from 'three'
import { toonMaterial } from '../../render/toonMaterial'
import type { SignLabel } from './pocketKit'

const CANVAS_WIDTH = 512
const BOARD_ASPECT = 0.3
const PLAQUE_ASPECT = 0.4
const BOARD_INK = '#3a2a1c'
const PLAQUE_STONE = '#cfc7b4'
const PLAQUE_DARK = '#4a443a'
const PLAQUE_LIGHT = '#f2ecdc'
const FONT_FAMILY = "'Trebuchet MS', 'Arial Rounded MT Bold', sans-serif"
const MAXIMUM_FONT_SIZE = 96
const MINIMUM_FONT_SIZE = 28
const SIDE_PADDING = 36

type LabelMaterial = ReturnType<typeof toonMaterial>

const materialsByKey = new Map<string, LabelMaterial>()

function aspectOf(style: SignLabel['style']) {
  return style === 'board' ? BOARD_ASPECT : PLAQUE_ASPECT
}

function fittedFontSize(context: CanvasRenderingContext2D, text: string) {
  for (let size = MAXIMUM_FONT_SIZE; size > MINIMUM_FONT_SIZE; size -= 4) {
    context.font = `bold ${size}px ${FONT_FAMILY}`
    if (context.measureText(text).width <= CANVAS_WIDTH - SIDE_PADDING * 2) return size
  }
  return MINIMUM_FONT_SIZE
}

function drawPlaqueBackground(context: CanvasRenderingContext2D, height: number) {
  context.fillStyle = PLAQUE_STONE
  context.fillRect(0, 0, CANVAS_WIDTH, height)
  context.strokeStyle = PLAQUE_DARK
  context.lineWidth = 6
  context.strokeRect(14, 14, CANVAS_WIDTH - 28, height - 28)
  context.strokeStyle = PLAQUE_LIGHT
  context.strokeRect(20, 20, CANVAS_WIDTH - 40, height - 40)
}

function drawText(context: CanvasRenderingContext2D, label: SignLabel, height: number) {
  const centreX = CANVAS_WIDTH / 2
  const centreY = height / 2 + 4
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.lineJoin = 'round'
  context.font = `bold ${fittedFontSize(context, label.text)}px ${FONT_FAMILY}`
  if (label.style === 'plaque') {
    context.fillStyle = PLAQUE_LIGHT
    context.fillText(label.text, centreX + 2, centreY + 3)
    context.fillStyle = PLAQUE_DARK
    context.fillText(label.text, centreX, centreY)
    return
  }
  context.strokeStyle = BOARD_INK
  context.lineWidth = 3
  context.fillStyle = BOARD_INK
  context.strokeText(label.text, centreX, centreY)
  context.fillText(label.text, centreX, centreY)
}

function labelTexture(label: SignLabel) {
  const canvas = document.createElement('canvas')
  const height = Math.round(CANVAS_WIDTH * aspectOf(label.style))
  canvas.width = CANVAS_WIDTH
  canvas.height = height
  const context = canvas.getContext('2d')!
  if (label.style === 'plaque') drawPlaqueBackground(context, height)
  drawText(context, label, height)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function labelMaterial(label: SignLabel) {
  const key = `${label.style}:${label.text}`
  const cached = materialsByKey.get(key)
  if (cached) return cached
  const material = toonMaterial({ variation: 'none' })
  material.map = labelTexture(label)
  material.transparent = label.style === 'board'
  material.depthWrite = label.style === 'plaque'
  material.side = DoubleSide
  material.polygonOffset = true
  material.polygonOffsetFactor = -2
  material.polygonOffsetUnits = -2
  materialsByKey.set(key, material)
  return material
}

function labelMesh(label: SignLabel) {
  const mesh = new Mesh(new PlaneGeometry(label.width, label.width * aspectOf(label.style)), labelMaterial(label))
  const right = new Vector3().crossVectors(label.up, label.normal).normalize()
  mesh.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(right, label.up, label.normal))
  mesh.position.copy(label.position)
  mesh.name = `label-${label.text}`
  return mesh
}

export function signLabelGroup(labels: SignLabel[]) {
  const group = new Group()
  if (typeof document === 'undefined' || labels.length === 0) return group
  group.add(...labels.map(labelMesh))
  return group
}
