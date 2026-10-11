import { BufferGeometry, ConeGeometry, DoubleSide, Float32BufferAttribute, Group, LatheGeometry, Mesh, Vector2, type Material } from 'three'
import { toonMaterial } from '../render/toonMaterial'

type BirdKind = 'gull' | 'small'
type Side = 'left' | 'right'
type PanelCorner = [number, number, number]

export interface BirdModel {
  root: Group
  leftWing: Group
  rightWing: Group
  leftOuterWing: Group
  rightOuterWing: Group
}

interface BirdColours {
  body: string
  beak: string
  tail: string
  innerWing: string
  outerWing: string
}

interface BirdModelAssets {
  bodyGeometry: BufferGeometry
  beakGeometry: BufferGeometry
  tailGeometry: BufferGeometry
  leftInnerWingGeometry: BufferGeometry
  rightInnerWingGeometry: BufferGeometry
  leftOuterWingGeometry: BufferGeometry
  rightOuterWingGeometry: BufferGeometry
  bodyMaterial: Material
  beakMaterial: Material
  tailMaterial: Material
  innerWingMaterial: Material
  outerWingMaterial: Material
}

interface WingAssembly {
  inner: Group
  outer: Group
}

const halfSpanByKind: Record<BirdKind, number> = { gull: 0.36, small: 0.15 }
const rootScaleByKind: Record<BirdKind, number> = { gull: 1, small: 0.8 }
const coloursByKind: Record<BirdKind, BirdColours> = {
  gull: { body: '#f4f4f0', beak: '#f2b33d', tail: '#f4f4f0', innerWing: '#d4d8dc', outerWing: '#7f858c' },
  small: { body: '#4a4a52', beak: '#2b2a2f', tail: '#4a4a52', innerWing: '#4a4a52', outerWing: '#4a4a52' },
}

const bodyProfile: [number, number][] = [
  [0, -0.16],
  [0.03, -0.11],
  [0.05, -0.02],
  [0.048, 0.05],
  [0.036, 0.09],
  [0.026, 0.12],
  [0, 0.135],
]

const tailCorners: PanelCorner[] = [
  [-0.13, 0, 0.02],
  [-0.13, 0, -0.02],
  [-0.21, 0, -0.05],
  [-0.21, 0, 0.05],
]

const shoulderX = 0.02
const shoulderY = 0.02
const shoulderZ = 0.03
const beakPositionX = 0.155
const beakRadius = 0.012
const beakLength = 0.045
const beakSegments = 5
const latheSegments = 8
const innerWingSpanFraction = 0.45
const outerWingSpanFraction = 0.55

const assetsCache = new Map<BirdKind, BirdModelAssets>()

export function createBirdModel(kind: BirdKind): BirdModel {
  const assets = assetsForKind(kind)
  const halfSpan = halfSpanByKind[kind]
  const root = new Group()
  root.scale.setScalar(rootScaleByKind[kind])
  root.add(new Mesh(assets.bodyGeometry, assets.bodyMaterial))
  root.add(createBeak(assets))
  root.add(new Mesh(assets.tailGeometry, assets.tailMaterial))
  const leftWing = createWingAssembly(assets, halfSpan, 'left')
  const rightWing = createWingAssembly(assets, halfSpan, 'right')
  root.add(leftWing.inner, rightWing.inner)
  return {
    root,
    leftWing: leftWing.inner,
    rightWing: rightWing.inner,
    leftOuterWing: leftWing.outer,
    rightOuterWing: rightWing.outer,
  }
}

function assetsForKind(kind: BirdKind): BirdModelAssets {
  const cached = assetsCache.get(kind)
  if (cached !== undefined) {
    return cached
  }
  const created = createAssets(kind)
  assetsCache.set(kind, created)
  return created
}

function createAssets(kind: BirdKind): BirdModelAssets {
  const colours = coloursByKind[kind]
  const halfSpan = halfSpanByKind[kind]
  return {
    bodyGeometry: createBodyGeometry(),
    beakGeometry: createBeakGeometry(),
    tailGeometry: createPanelGeometry(tailCorners),
    leftInnerWingGeometry: createInnerWingGeometry(halfSpan, 'left'),
    rightInnerWingGeometry: createInnerWingGeometry(halfSpan, 'right'),
    leftOuterWingGeometry: createOuterWingGeometry(halfSpan, 'left'),
    rightOuterWingGeometry: createOuterWingGeometry(halfSpan, 'right'),
    bodyMaterial: toonMaterial({ color: colours.body, variation: 'none' }),
    beakMaterial: toonMaterial({ color: colours.beak, variation: 'none' }),
    tailMaterial: toonMaterial({ color: colours.tail, variation: 'none' }),
    innerWingMaterial: createWingMaterial(colours.innerWing),
    outerWingMaterial: createWingMaterial(colours.outerWing),
  }
}

function createWingMaterial(colour: string): Material {
  const material = toonMaterial({ color: colour, variation: 'none' })
  material.side = DoubleSide
  return material
}

function createBeak(assets: BirdModelAssets): Mesh {
  const beak = new Mesh(assets.beakGeometry, assets.beakMaterial)
  beak.position.x = beakPositionX
  return beak
}

function createWingAssembly(assets: BirdModelAssets, halfSpan: number, side: Side): WingAssembly {
  const direction = side === 'left' ? 1 : -1
  const inner = new Group()
  inner.position.set(shoulderX, shoulderY, direction * shoulderZ)
  inner.add(new Mesh(innerWingGeometryFor(assets, side), assets.innerWingMaterial))
  const outer = new Group()
  outer.position.set(0, 0, direction * halfSpan * innerWingSpanFraction)
  outer.add(new Mesh(outerWingGeometryFor(assets, side), assets.outerWingMaterial))
  inner.add(outer)
  return { inner, outer }
}

function innerWingGeometryFor(assets: BirdModelAssets, side: Side): BufferGeometry {
  if (side === 'left') {
    return assets.leftInnerWingGeometry
  }
  return assets.rightInnerWingGeometry
}

function outerWingGeometryFor(assets: BirdModelAssets, side: Side): BufferGeometry {
  if (side === 'left') {
    return assets.leftOuterWingGeometry
  }
  return assets.rightOuterWingGeometry
}

function createBodyGeometry(): BufferGeometry {
  const points = bodyProfile.map(([radius, length]) => new Vector2(radius, length))
  const geometry = new LatheGeometry(points, latheSegments)
  geometry.rotateZ(-Math.PI / 2)
  return geometry
}

function createBeakGeometry(): BufferGeometry {
  const geometry = new ConeGeometry(beakRadius, beakLength, beakSegments)
  geometry.rotateZ(-Math.PI / 2)
  return geometry
}

function createInnerWingGeometry(halfSpan: number, side: Side): BufferGeometry {
  const span = halfSpan * innerWingSpanFraction
  const corners: PanelCorner[] = [
    [0.05, 0, 0],
    [-0.05, 0, 0],
    [-0.045, 0, span],
    [0.035, 0, span],
  ]
  return createPanelGeometry(side === 'left' ? corners : mirrorAcrossZ(corners))
}

function createOuterWingGeometry(halfSpan: number, side: Side): BufferGeometry {
  const span = halfSpan * outerWingSpanFraction
  const corners: PanelCorner[] = [
    [0.035, 0, 0],
    [-0.045, 0, 0],
    [-0.09, 0, span],
    [-0.01, 0, span],
  ]
  return createPanelGeometry(side === 'left' ? corners : mirrorAcrossZ(corners))
}

function mirrorAcrossZ(corners: PanelCorner[]): PanelCorner[] {
  return corners.map(([x, y, z]): PanelCorner => [x, y, -z])
}

function createPanelGeometry(corners: PanelCorner[]): BufferGeometry {
  const [first, second, third, fourth] = corners
  const positions = [...first, ...second, ...third, ...first, ...third, ...fourth]
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return geometry
}
