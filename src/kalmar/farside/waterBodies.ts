import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import { SEA_RADIUS } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import { directionToAntipodeUnits, plotMapping } from './antipodeFrame'
import { farsidePlots, type FarsidePlot } from './layout'
import type { WaterBodyDefinition } from './plotParts'

export interface FarsideShore {
  isWater: boolean
  shoreDistance: number
}

interface WaterChain {
  directions: Vector3[]
  radii: number[]
  boundsCentre: Vector3
  boundsCosine: number
}

const CHAIN_SPACING_UNITS = 1.6
const SHORE_REACH_UNITS = 2
const CAP_SEGMENTS = 10

function sampleCount(curve: CatmullRomCurve3) {
  return Math.max(2, Math.ceil(curve.getLength() / CHAIN_SPACING_UNITS) + 1)
}

function radiusAt(radii: number[], fraction: number) {
  const scaled = fraction * (radii.length - 1)
  const lower = Math.min(radii.length - 2, Math.floor(scaled))
  return MathUtils.lerp(radii[lower], radii[lower + 1], scaled - lower)
}

function boundsOf(directions: Vector3[], radii: number[]) {
  const centre = directions.reduce((sum, direction) => sum.add(direction), new Vector3()).normalize()
  const farthestAngle = Math.max(...directions.map((direction, index) => centre.angleTo(direction) + radii[index] / SEA_RADIUS))
  return { boundsCentre: centre, boundsCosine: Math.cos(Math.min(Math.PI, farthestAngle + SHORE_REACH_UNITS / SEA_RADIUS)) }
}

function waterChain(plot: FarsidePlot, definition: WaterBodyDefinition): WaterChain {
  const mapping = plotMapping(plot)
  const controls = definition.points.map((point) => mapping.directionAt(point).multiplyScalar(SEA_RADIUS))
  const curve = new CatmullRomCurve3(controls, false, 'centripetal')
  const count = sampleCount(curve)
  const directions = Array.from({ length: count }, (_, index) => curve.getPoint(index / (count - 1)).normalize())
  const radii = directions.map((_, index) => radiusAt(definition.radii, index / (count - 1)))
  return { directions, radii, ...boundsOf(directions, radii) }
}

const chains = Object.values<FarsidePlot>(farsidePlots).flatMap((plot) => plot.kit.waterBodies.map((body) => waterChain(plot, body)))
const closestPoint = new Vector3()
const chordStart = new Vector3()
const chordSpan = new Vector3()

function signedDistanceToChain(chain: WaterChain, direction: Vector3) {
  let nearest = Infinity
  for (let index = 0; index < chain.directions.length - 1; index++) {
    chordStart.copy(chain.directions[index])
    chordSpan.copy(chain.directions[index + 1]).sub(chordStart)
    const fraction = MathUtils.clamp(direction.clone().sub(chordStart).dot(chordSpan) / chordSpan.lengthSq(), 0, 1)
    closestPoint.copy(chordStart).addScaledVector(chordSpan, fraction).normalize()
    const distance = Math.acos(MathUtils.clamp(direction.dot(closestPoint), -1, 1)) * SEA_RADIUS
    nearest = Math.min(nearest, distance - MathUtils.lerp(chain.radii[index], chain.radii[index + 1], fraction))
  }
  return nearest
}

export function farsideShoreAt(direction: Vector3): FarsideShore | null {
  let signedDistance = Infinity
  for (const chain of chains) {
    if (direction.dot(chain.boundsCentre) < chain.boundsCosine) continue
    signedDistance = Math.min(signedDistance, signedDistanceToChain(chain, direction))
  }
  if (signedDistance > SHORE_REACH_UNITS) return null
  return { isWater: signedDistance < 0, shoreDistance: Math.abs(signedDistance) }
}

function offsetDirection(centre: Vector3, offset: Vector3) {
  return centre.clone().addScaledVector(offset, 1 / SEA_RADIUS).normalize()
}

function sideAndForward(chain: WaterChain, index: number) {
  const before = chain.directions[Math.max(0, index - 1)]
  const after = chain.directions[Math.min(chain.directions.length - 1, index + 1)]
  const centre = chain.directions[index]
  const forward = after.clone().sub(before)
  forward.addScaledVector(centre, -forward.dot(centre)).normalize()
  return { forward, side: new Vector3().crossVectors(centre, forward).normalize() }
}

function capPoints(centre: Vector3, side: Vector3, forward: Vector3, radius: number, isEnd: boolean) {
  const sign = isEnd ? 1 : -1
  return Array.from({ length: CAP_SEGMENTS - 1 }, (_, step) => {
    const angle = ((step + 1) / CAP_SEGMENTS) * Math.PI
    const offset = side.clone().multiplyScalar(Math.cos(angle) * sign).addScaledVector(forward, Math.sin(angle) * sign)
    return offsetDirection(centre, offset.multiplyScalar(radius))
  })
}

export function waterOutline(bodyIndex: number, shrinkUnits: number): UnitPoint[] {
  const chain = chains[bodyIndex]
  const radii = chain.radii.map((radius) => Math.max(0.3, radius - shrinkUnits))
  const frames = chain.directions.map((_, index) => sideAndForward(chain, index))
  const last = chain.directions.length - 1
  const edge = (index: number, sign: number) => offsetDirection(chain.directions[index], frames[index].side.clone().multiplyScalar(sign * radii[index]))
  const leftSide = chain.directions.map((_, index) => edge(index, 1))
  const rightSide = chain.directions.map((_, index) => edge(index, -1)).reverse()
  const endCap = capPoints(chain.directions[last], frames[last].side, frames[last].forward, radii[last], true)
  const startCap = capPoints(chain.directions[0], frames[0].side, frames[0].forward, radii[0], false)
  return [...leftSide, ...endCap, ...rightSide, ...startCap].map(directionToAntipodeUnits)
}

export function waterBodyCount() {
  return chains.length
}
