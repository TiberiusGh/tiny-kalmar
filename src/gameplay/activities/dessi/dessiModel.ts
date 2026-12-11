import { CanvasTexture, Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3, type BufferGeometry } from 'three'
import { mergedMesh } from '../../../kalmar/meshParts'
import { DESSI_LENGTH } from '../../../kalmar/world/pockets/dessiBerths'
import { bikeRackParts } from './dessiBikes'
import { boxPart, cylinderPart, hullPart } from './dessiParts'

const MODEL_LENGTH = 5
export const DESSI_MODEL_SCALE = DESSI_LENGTH / MODEL_LENGTH
const AFT_DECK_CENTRE_ALONG = -1.55
const DECK_TOP = 0.55
const SUN_DECK_TOP = 1.52

const COLORS = {
  hull: new Color('#2cc4e0'),
  hullDark: new Color('#1b94b3'),
  deck: new Color('#cdd3d4'),
  white: new Color('#f3f5f4'),
  window: new Color('#2c4458'),
  roof: new Color('#3a424b'),
  sunDeck: new Color('#c9a56a'),
  rail: new Color('#f3f5f4'),
  stack: new Color('#2a2f35'),
}
const HULL_OUTLINE: [number, number][] = [
  [-2.5, -0.37],
  [1.7, -0.37],
  [2.5, -0.14],
  [2.5, 0.14],
  [1.7, 0.37],
  [-2.5, 0.37],
]
const HULL_OFFSET = 0.7
const HULL_BOTTOM = -0.25
const HULL_TOP = 0.45
const NAME_TEXT = 'DESSI'

function hullParts() {
  return [HULL_OFFSET, -HULL_OFFSET].flatMap((offset) => [
    hullPart(HULL_OUTLINE, HULL_BOTTOM, HULL_TOP, offset, COLORS.hull),
    hullPart(
      HULL_OUTLINE.map(([along, across]) => [along * 0.98, across * 1.02] as [number, number]),
      HULL_BOTTOM,
      -0.02,
      offset,
      COLORS.hullDark,
    ),
  ])
}

function deckParts() {
  return [boxPart([-0.05, HULL_TOP + 0.05, 0], [4.9, 0.1, 2.1], COLORS.deck), boxPart([2.0, HULL_TOP - 0.05, 0], [0.7, 0.2, 1.1], COLORS.hull)]
}

function windowBand(along: number, length: number, bottom: number, top: number, halfWidth: number) {
  const height = top - bottom
  return [
    boxPart([along, bottom + height / 2, halfWidth], [length, height, 0.04], COLORS.window),
    boxPart([along, bottom + height / 2, -halfWidth], [length, height, 0.04], COLORS.window),
  ]
}

function saloonParts() {
  return [
    boxPart([0.4, DECK_TOP + 0.45, 0], [2.6, 0.9, 1.9], COLORS.white),
    ...windowBand(0.4, 2.3, 0.88, 1.24, 0.96),
    boxPart([1.72, 1.06, 0], [0.04, 0.36, 1.7], COLORS.window),
    boxPart([0.45, SUN_DECK_TOP - 0.035, 0], [2.9, 0.07, 2.0], COLORS.sunDeck),
  ]
}

function wheelhouseParts() {
  return [
    boxPart([1.1, 1.85, 0], [1.2, 0.66, 1.4], COLORS.white),
    boxPart([1.71, 1.92, 0], [0.04, 0.34, 1.25], COLORS.window),
    ...windowBand(1.1, 1.0, 1.75, 2.09, 0.71),
    boxPart([1.1, 2.2, 0], [1.5, 0.07, 1.7], COLORS.roof),
    cylinderPart([0.25, 1.8, 0.45], 0.07, 0.6, COLORS.stack),
    cylinderPart([1.0, 2.6, 0], 0.02, 0.75, COLORS.rail),
    boxPart([1.0, 2.85, 0], [0.04, 0.04, 0.4], COLORS.rail),
    boxPart([1.2, 2.3, 0.3], [0.2, 0.08, 0.08], COLORS.deck),
  ]
}

function railParts() {
  const posts: BufferGeometry[] = []
  const railHeight = 0.38
  const addPost = (along: number, across: number, base: number) =>
    posts.push(boxPart([along, base + railHeight / 2, across], [0.04, railHeight, 0.04], COLORS.rail))
  for (const side of [-1, 1]) {
    for (let along = -1.4; along <= 0.45; along += 0.37) addPost(along, side * 0.97, SUN_DECK_TOP)
    posts.push(boxPart([-0.45, SUN_DECK_TOP + railHeight, side * 0.97], [1.9, 0.04, 0.04], COLORS.rail))
    posts.push(boxPart([-0.45, SUN_DECK_TOP + railHeight / 2, side * 0.97], [1.9, 0.03, 0.03], COLORS.rail))
    for (let along = -2.4; along <= -0.95; along += 0.36) addPost(along, side * 1.0, DECK_TOP)
    posts.push(boxPart([-1.7, DECK_TOP + railHeight, side * 1.0], [1.6, 0.04, 0.04], COLORS.rail))
  }
  posts.push(boxPart([-1.4, SUN_DECK_TOP + railHeight, 0], [0.04, 0.04, 1.94], COLORS.rail))
  posts.push(boxPart([-2.46, DECK_TOP + railHeight, 0], [0.04, 0.04, 2.0], COLORS.rail))
  return posts
}

function ladderParts() {
  const height = SUN_DECK_TOP - DECK_TOP
  const sideBars = [-0.1, 0.1].map((across) => boxPart([-0.94, DECK_TOP + height / 2, across], [0.03, height, 0.03], COLORS.rail))
  const rungs = [0.2, 0.45, 0.7, 0.95].map((fraction) => boxPart([-0.94, DECK_TOP + height * fraction, 0], [0.03, 0.03, 0.2], COLORS.rail))
  return [...sideBars, ...rungs]
}

function nameTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 64
  const context = canvas.getContext('2d')!
  context.font = 'bold 52px sans-serif'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillStyle = '#ffffff'
  context.fillText(NAME_TEXT, 128, 34)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function namePlates() {
  if (typeof document === 'undefined') return []
  const material = new MeshBasicMaterial({ map: nameTexture(), transparent: true, depthWrite: false })
  return [1, -1].map((side) => {
    const plate = new Mesh(new PlaneGeometry(1.3, 0.32), material)
    plate.position.set(-0.3, 0.2, side * (HULL_OFFSET + 0.375))
    plate.rotation.y = side > 0 ? 0 : Math.PI
    return plate
  })
}

function bikeLoadParts() {
  return [...bikeRackParts(DECK_TOP, 1, -2.2, 4), ...bikeRackParts(DECK_TOP, -1, -2.2, 3)]
}

export function createDessiModel() {
  const geometries = [...hullParts(), ...deckParts(), ...saloonParts(), ...wheelhouseParts(), ...railParts(), ...ladderParts(), ...bikeLoadParts()]
  const hull = mergedMesh('dessi', geometries, true, 'none')
  const model = new Group()
  model.name = 'dessi'
  model.add(hull, ...namePlates())
  model.scale.setScalar(DESSI_MODEL_SCALE)
  return model
}

export const AFT_DECK_POSITION = new Vector3(AFT_DECK_CENTRE_ALONG, DECK_TOP, 0).multiplyScalar(DESSI_MODEL_SCALE)

export const DESSI_HULL_BOX = {
  halfAlong: DESSI_LENGTH / 2,
  halfAcross: (HULL_OFFSET + HULL_OUTLINE[1][1]) * DESSI_MODEL_SCALE,
  bottom: HULL_BOTTOM * DESSI_MODEL_SCALE,
  top: SUN_DECK_TOP * DESSI_MODEL_SCALE,
}
