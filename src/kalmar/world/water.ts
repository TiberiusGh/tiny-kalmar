import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { SEA_RADIUS } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import type { TangentAxes } from '../surfaceMapping'
import { globeDirection, placementAxes, placementMapping, surfaceDistance, unitsInFrame } from './globe'
import { pockets, type Pocket } from './layout'
import type { WaterBodyDefinition } from './pocketKit'

export interface Shore {
  isWater: boolean
  shoreDistance: number
  bodyRadius: number
}

export interface WaterChain {
  axes: TangentAxes
  closed: boolean
  directions: Vector3[]
  radii: number[]
  boundsCentre: Vector3
  boundsCosine: number
}

export interface WaterOutline {
  axes: TangentAxes
  rings: UnitPoint[][]
}

const CHAIN_SPACING_UNITS = 1.6
export const SHORE_REACH_UNITS = 4
const CAP_SEGMENTS = 10
const MINIMUM_OUTLINE_RADIUS = 0.3
const WIDEST_OPEN_WATER_RADIUS = 5
const POCKET_SHORE_MARGIN = 1.2

function sampleCount(curve: CatmullRomCurve3) {
  return Math.max(2, Math.ceil(curve.getLength() / CHAIN_SPACING_UNITS) + 1)
}

function radiusAt(radii: number[], fraction: number, closed: boolean) {
  const segmentCount = closed ? radii.length : radii.length - 1
  const scaled = fraction * segmentCount
  const lower = Math.min(segmentCount - 1, Math.floor(scaled))
  return MathUtils.lerp(radii[lower], radii[(lower + 1) % radii.length], scaled - lower)
}

function boundsOf(directions: Vector3[], radii: number[]) {
  const sum = directions.reduce((total, direction) => total.add(direction), new Vector3())
  const centre = sum.lengthSq() < 1e-6 ? directions[0].clone() : sum.normalize()
  const farthestAngle = Math.max(...directions.map((direction, index) => centre.angleTo(direction) + radii[index] / SEA_RADIUS))
  return { boundsCentre: centre, boundsCosine: Math.cos(Math.min(Math.PI, farthestAngle + SHORE_REACH_UNITS / SEA_RADIUS)) }
}

function openLandReach(direction: Vector3) {
  const builtPockets = Object.values<Pocket>(pockets).filter((pocket) => pocket.kit.flatRadius > 0)
  return Math.min(...builtPockets.map((pocket) => surfaceDistance(direction, globeDirection(pocket)) - pocket.kit.flatRadius - POCKET_SHORE_MARGIN))
}

function widenedIntoOpenLand(direction: Vector3, baseRadius: number) {
  return MathUtils.clamp(openLandReach(direction), baseRadius, WIDEST_OPEN_WATER_RADIUS)
}

function waterChain(pocket: Pocket, definition: WaterBodyDefinition): WaterChain {
  const axes = placementAxes(pocket)
  const mapping = placementMapping(pocket)
  const closed = definition.closed ?? false
  const controls = definition.points.map((point) => mapping.directionAt(point).multiplyScalar(SEA_RADIUS))
  const curve = new CatmullRomCurve3(controls, closed, 'centripetal')
  const count = sampleCount(curve)
  const lastFraction = closed ? (count - 1) / count : 1
  const fractions = Array.from({ length: count }, (_, index) => (index / (count - 1)) * lastFraction)
  const directions = fractions.map((fraction) => curve.getPoint(fraction).normalize())
  const baseRadii = fractions.map((fraction) => radiusAt(definition.radii, fraction, closed))
  const radii = definition.widensIntoOpenLand ? baseRadii.map((radius, index) => widenedIntoOpenLand(directions[index], radius)) : baseRadii
  return { axes, closed, directions, radii, ...boundsOf(directions, radii) }
}

export const waterChains = Object.values<Pocket>(pockets).flatMap((pocket) => pocket.kit.waterBodies.map((body) => waterChain(pocket, body)))

const closestPoint = new Vector3()
const chordStart = new Vector3()
const chordSpan = new Vector3()

function segmentCount(chain: WaterChain) {
  return chain.closed ? chain.directions.length : chain.directions.length - 1
}

function signedDistanceToChain(chain: WaterChain, direction: Vector3) {
  let nearest = Infinity
  let nearestRadius = 0
  for (let index = 0; index < segmentCount(chain); index++) {
    const nextIndex = (index + 1) % chain.directions.length
    chordStart.copy(chain.directions[index])
    chordSpan.copy(chain.directions[nextIndex]).sub(chordStart)
    const fraction = MathUtils.clamp(direction.clone().sub(chordStart).dot(chordSpan) / chordSpan.lengthSq(), 0, 1)
    closestPoint.copy(chordStart).addScaledVector(chordSpan, fraction).normalize()
    const radius = MathUtils.lerp(chain.radii[index], chain.radii[nextIndex], fraction)
    const signedDistance = surfaceDistance(direction, closestPoint) - radius
    if (signedDistance >= nearest) continue
    nearest = signedDistance
    nearestRadius = radius
  }
  return { signedDistance: nearest, radius: nearestRadius }
}

export function shoreAt(direction: Vector3): Shore | null {
  let nearest = { signedDistance: Infinity, radius: 0 }
  for (const chain of waterChains) {
    if (direction.dot(chain.boundsCentre) < chain.boundsCosine) continue
    const candidate = signedDistanceToChain(chain, direction)
    if (candidate.signedDistance < nearest.signedDistance) nearest = candidate
  }
  if (nearest.signedDistance > SHORE_REACH_UNITS) return null
  return { isWater: nearest.signedDistance < 0, shoreDistance: Math.abs(nearest.signedDistance), bodyRadius: nearest.radius }
}

function offsetDirection(centre: Vector3, offset: Vector3) {
  return centre
    .clone()
    .addScaledVector(offset, 1 / SEA_RADIUS)
    .normalize()
}

function sideAndForward(chain: WaterChain, index: number) {
  const count = chain.directions.length
  const before = chain.closed ? chain.directions[(index - 1 + count) % count] : chain.directions[Math.max(0, index - 1)]
  const after = chain.closed ? chain.directions[(index + 1) % count] : chain.directions[Math.min(count - 1, index + 1)]
  const centre = chain.directions[index]
  const forward = after.clone().sub(before)
  forward.addScaledVector(centre, -forward.dot(centre)).normalize()
  return { forward, side: new Vector3().crossVectors(centre, forward).normalize() }
}

function capPoints(centre: Vector3, side: Vector3, forward: Vector3, radius: number, isEnd: boolean) {
  const sign = isEnd ? 1 : -1
  return Array.from({ length: CAP_SEGMENTS - 1 }, (_, step) => {
    const angle = ((step + 1) / CAP_SEGMENTS) * Math.PI
    const offset = side
      .clone()
      .multiplyScalar(Math.cos(angle) * sign)
      .addScaledVector(forward, Math.sin(angle) * sign)
    return offsetDirection(centre, offset.multiplyScalar(radius))
  })
}

function sideLine(chain: WaterChain, radii: number[], sign: number) {
  return chain.directions.map((direction, index) => offsetDirection(direction, sideAndForward(chain, index).side.multiplyScalar(sign * radii[index])))
}

export function waterOutline(chain: WaterChain, shrinkUnits: number): WaterOutline {
  const radii = chain.radii.map((radius) => Math.max(MINIMUM_OUTLINE_RADIUS, radius - shrinkUnits))
  const toUnits = (directions: Vector3[]) => directions.map((direction) => unitsInFrame(chain.axes, direction))
  if (chain.closed) return { axes: chain.axes, rings: [toUnits(sideLine(chain, radii, 1)), toUnits(sideLine(chain, radii, -1))] }
  const last = chain.directions.length - 1
  const startFrame = sideAndForward(chain, 0)
  const endFrame = sideAndForward(chain, last)
  const ring = [
    ...sideLine(chain, radii, 1),
    ...capPoints(chain.directions[last], endFrame.side, endFrame.forward, radii[last], true),
    ...sideLine(chain, radii, -1).reverse(),
    ...capPoints(chain.directions[0], startFrame.side, startFrame.forward, radii[0], false),
  ]
  return { axes: chain.axes, rings: [toUnits(ring)] }
}
