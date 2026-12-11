import { Color, Vector3 } from 'three'
import { createSeededRandom, type SeededRandom } from '../../world/seededRandom'
import { surfacePoint } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { surfaceDirection } from '../surfaceMapping'

const STEM_COLOR = new Color('#3f8a4a')
const LEAF_COLORS = [new Color('#5aa85c'), new Color('#4f9b55')]
const PETAL_COLORS = ['#f06a8b', '#f5c542', '#ffffff', '#b58be0', '#ff9d4d', '#6fa8f0']
const WARM_CENTRE_COLOR = new Color('#8a4b1f')
const SUNNY_CENTRE_COLOR = new Color('#f5c542')
const STEM_RADIUS = 0.009
const STEM_SIDE_COUNT = 3
const MAXIMUM_LEAN = 0.35
const LEAF_LENGTH = 0.07
const TULIP_PETALS = 5
const LAVENDER_BUDS = 4
const DAISY_PETALS = 9
const DAISY_WHITE = new Color('#fbf8ef')
const LAVENDER_PURPLE = new Color('#9a7bd6')

type FlowerKind = 'open' | 'tulip' | 'daisy' | 'lavender'
const LEAF_HALF_WIDTH = 0.022

interface FlowerAxes {
  base: Vector3
  stalk: Vector3
  firstSide: Vector3
  secondSide: Vector3
}

interface FlowerSpec {
  stemHeight: number
  headRadius: number
  petalCount: number
  petalColor: Color
  centreColor: Color
  leanAngle: number
  leanAmount: number
}

function sidewaysPair(direction: Vector3) {
  const reference = Math.abs(direction.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
  const firstSide = direction.clone().cross(reference).normalize()
  return [firstSide, direction.clone().cross(firstSide).normalize()] as const
}

function radialOffset(axes: FlowerAxes, angle: number, radius: number) {
  return axes.firstSide
    .clone()
    .multiplyScalar(Math.cos(angle) * radius)
    .add(axes.secondSide.clone().multiplyScalar(Math.sin(angle) * radius))
}

function flowerAxes(centre: UnitPoint, spec: FlowerSpec, lift: number): FlowerAxes {
  const up = surfaceDirection(centre)
  const [firstSide, secondSide] = sidewaysPair(up)
  const lean = firstSide
    .clone()
    .multiplyScalar(Math.cos(spec.leanAngle))
    .add(secondSide.clone().multiplyScalar(Math.sin(spec.leanAngle)))
  const stalk = up.clone().add(lean.multiplyScalar(spec.leanAmount)).normalize()
  const [stalkFirstSide, stalkSecondSide] = sidewaysPair(stalk)
  return { base: surfacePoint(centre, lift), stalk, firstSide: stalkFirstSide, secondSide: stalkSecondSide }
}

function addDoubleSidedTriangle(soup: TriangleSoup, a: Vector3, b: Vector3, c: Vector3, facing: Vector3, color: Color) {
  soup.addFacingTriangle(a, b, c, facing, color)
  soup.addFacingTriangle(a, c, b, facing, color)
}

function addStem(soup: TriangleSoup, axes: FlowerAxes, height: number) {
  const top = axes.base.clone().add(axes.stalk.clone().multiplyScalar(height))
  const bottomRing = Array.from({ length: STEM_SIDE_COUNT }, (_, side) =>
    axes.base.clone().add(radialOffset(axes, (side / STEM_SIDE_COUNT) * Math.PI * 2, STEM_RADIUS)),
  )
  const topRing = bottomRing.map((corner) => corner.clone().add(top).sub(axes.base))
  bottomRing.forEach((corner, side) => {
    const next = (side + 1) % STEM_SIDE_COUNT
    soup.addQuad(corner, bottomRing[next], topRing[next], topRing[side], STEM_COLOR)
  })
  return top
}

function addLeaf(soup: TriangleSoup, axes: FlowerAxes, heightAlongStem: number, angle: number, color: Color) {
  const attachment = axes.base.clone().add(axes.stalk.clone().multiplyScalar(heightAlongStem))
  const outward = radialOffset(axes, angle, 1)
  const sideways = radialOffset(axes, angle + Math.PI / 2, LEAF_HALF_WIDTH)
  const middle = attachment
    .clone()
    .add(outward.clone().multiplyScalar(LEAF_LENGTH * 0.5))
    .add(axes.stalk.clone().multiplyScalar(LEAF_LENGTH * 0.12))
  const tip = attachment
    .clone()
    .add(outward.multiplyScalar(LEAF_LENGTH))
    .add(axes.stalk.clone().multiplyScalar(LEAF_LENGTH * 0.35))
  addDoubleSidedTriangle(soup, attachment, middle.clone().add(sideways), tip, axes.stalk, color)
  addDoubleSidedTriangle(soup, attachment, tip, middle.clone().sub(sideways), axes.stalk, color)
}

function addPetal(soup: TriangleSoup, axes: FlowerAxes, headCentre: Vector3, angle: number, spec: FlowerSpec) {
  const halfAngle = (Math.PI / spec.petalCount) * 0.8
  const lip = spec.headRadius * 0.45
  const pointAt = (pointAngle: number, radius: number, rise: number) =>
    headCentre
      .clone()
      .add(radialOffset(axes, pointAngle, radius))
      .add(axes.stalk.clone().multiplyScalar(rise))
  const inner = pointAt(angle, spec.headRadius * 0.2, 0)
  const left = pointAt(angle - halfAngle, spec.headRadius * 0.75, lip * 0.45)
  const right = pointAt(angle + halfAngle, spec.headRadius * 0.75, lip * 0.45)
  const tip = pointAt(angle, spec.headRadius, lip)
  addDoubleSidedTriangle(soup, inner, left, tip, axes.stalk, spec.petalColor)
  addDoubleSidedTriangle(soup, inner, tip, right, axes.stalk, spec.petalColor)
}

function addCentre(soup: TriangleSoup, axes: FlowerAxes, headCentre: Vector3, spec: FlowerSpec) {
  const radius = spec.headRadius * 0.3
  const dome = headCentre.clone().add(axes.stalk.clone().multiplyScalar(radius * 0.9))
  const ring = Array.from({ length: 5 }, (_, corner) =>
    headCentre
      .clone()
      .add(radialOffset(axes, (corner / 5) * Math.PI * 2, radius))
      .add(axes.stalk.clone().multiplyScalar(radius * 0.15)),
  )
  ring.forEach((corner, index) => soup.addFacingTriangle(corner, ring[(index + 1) % ring.length], dome, axes.stalk, spec.centreColor))
}

function flowerSpec(random: SeededRandom): FlowerSpec {
  const petalColor = new Color(random.pick(PETAL_COLORS))
  const isSunny = petalColor.r > 0.9 && petalColor.g > 0.7 && petalColor.b < 0.4
  return {
    stemHeight: random.range(0.09, 0.15),
    headRadius: random.range(0.065, 0.085),
    petalCount: random.next() < 0.7 ? 5 : 6,
    petalColor,
    centreColor: isSunny ? WARM_CENTRE_COLOR : SUNNY_CENTRE_COLOR,
    leanAngle: random.range(0, Math.PI * 2),
    leanAmount: random.range(0, MAXIMUM_LEAN),
  }
}

function addTulipCup(soup: TriangleSoup, axes: FlowerAxes, headCentre: Vector3, spec: FlowerSpec) {
  const pointAt = (angle: number, radius: number, rise: number) =>
    headCentre
      .clone()
      .add(radialOffset(axes, angle, radius))
      .add(axes.stalk.clone().multiplyScalar(rise))
  const cupHeight = spec.headRadius * 1.3
  for (let petal = 0; petal < TULIP_PETALS; petal++) {
    const angle = spec.leanAngle + (petal / TULIP_PETALS) * Math.PI * 2
    const halfAngle = Math.PI / TULIP_PETALS
    const base = pointAt(angle, spec.headRadius * 0.15, 0)
    const left = pointAt(angle - halfAngle, spec.headRadius * 0.55, cupHeight * 0.55)
    const right = pointAt(angle + halfAngle, spec.headRadius * 0.55, cupHeight * 0.55)
    const tip = pointAt(angle, spec.headRadius * 0.45, cupHeight)
    const outward = radialOffset(axes, angle, 1)
    soup.addFacingTriangle(base, left, tip, outward, spec.petalColor)
    soup.addFacingTriangle(base, tip, right, outward, spec.petalColor)
  }
}

function addLavenderSpike(soup: TriangleSoup, axes: FlowerAxes, headCentre: Vector3, spec: FlowerSpec) {
  for (let bud = 0; bud < LAVENDER_BUDS; bud++) {
    const budCentre = headCentre.clone().add(axes.stalk.clone().multiplyScalar(bud * spec.headRadius * 0.45 - spec.headRadius * 0.3))
    const radius = spec.headRadius * (0.38 - bud * 0.05)
    const top = budCentre.clone().add(axes.stalk.clone().multiplyScalar(radius * 1.6))
    const ring = Array.from({ length: 3 }, (_, corner) => budCentre.clone().add(radialOffset(axes, spec.leanAngle + bud + (corner / 3) * Math.PI * 2, radius)))
    ring.forEach((corner, index) =>
      soup.addFacingTriangle(
        corner,
        ring[(index + 1) % ring.length],
        top,
        corner.clone().sub(budCentre).add(axes.stalk.clone().multiplyScalar(radius)),
        spec.petalColor,
      ),
    )
  }
}

function addOpenBloom(soup: TriangleSoup, axes: FlowerAxes, headCentre: Vector3, spec: FlowerSpec, petalTurn: number) {
  for (let petal = 0; petal < spec.petalCount; petal++) addPetal(soup, axes, headCentre, petalTurn + (petal / spec.petalCount) * Math.PI * 2, spec)
  addCentre(soup, axes, headCentre, spec)
}

function flowerKind(random: SeededRandom): FlowerKind {
  const roll = random.next()
  if (roll < 0.2) return 'tulip'
  if (roll < 0.35) return 'lavender'
  if (roll < 0.55) return 'daisy'
  return 'open'
}

function adjustedSpec(spec: FlowerSpec, kind: FlowerKind): FlowerSpec {
  if (kind === 'daisy') return { ...spec, petalCount: DAISY_PETALS, petalColor: DAISY_WHITE, centreColor: SUNNY_CENTRE_COLOR }
  if (kind === 'lavender') return { ...spec, petalColor: LAVENDER_PURPLE, stemHeight: spec.stemHeight * 1.2, headRadius: spec.headRadius * 0.8 }
  if (kind === 'tulip') return { ...spec, stemHeight: spec.stemHeight * 1.25, leanAmount: spec.leanAmount * 0.4 }
  return spec
}

export function addFlower(soup: TriangleSoup, centre: UnitPoint, lift: number, seed: number) {
  const random = createSeededRandom(seed)
  const baseSpec = flowerSpec(random)
  const kind = flowerKind(random)
  const spec = adjustedSpec(baseSpec, kind)
  const axes = flowerAxes(centre, spec, lift)
  const headCentre = addStem(soup, axes, spec.stemHeight)
  const firstLeafAngle = random.range(0, Math.PI * 2)
  addLeaf(soup, axes, spec.stemHeight * 0.2, firstLeafAngle, LEAF_COLORS[0])
  addLeaf(soup, axes, spec.stemHeight * 0.45, firstLeafAngle + Math.PI * 0.85, LEAF_COLORS[1])
  addLeaf(soup, axes, spec.stemHeight * 0.05, firstLeafAngle + Math.PI * 1.5, LEAF_COLORS[0])
  const petalTurn = random.range(0, Math.PI * 2)
  if (kind === 'tulip') return addTulipCup(soup, axes, headCentre, spec)
  if (kind === 'lavender') return addLavenderSpike(soup, axes, headCentre, spec)
  addOpenBloom(soup, axes, headCentre, spec, petalTurn)
}
