import { Color, type BufferGeometry } from 'three'
import { paintedGeometry } from '../meshParts'
import { SEA_RADIUS } from '../projection'
import { capGeometry, orientedRing } from '../sphericalGeometry'
import { withSurfaceMapping } from '../surfaceMapping'
import { antipodeMapping } from './antipodeFrame'
import { waterBodyCount, waterOutline } from './waterBodies'

const WATER_MAX_EDGE = 2.2
const SHALLOW_OUTER_WIDTH = 1.7
const SHALLOW_INNER_WIDTH = 0.8
const FOAM_NEAR_WIDTH = 0.85
const FOAM_FAR_WIDTH = 1.2

function bodyIndices() {
  return Array.from({ length: waterBodyCount() }, (_, index) => index)
}

function ringGeometry(bodyIndex: number, outerShrink: number, innerShrink: number, heightAboveSea: number) {
  const outer = orientedRing(waterOutline(bodyIndex, outerShrink), true)
  const holes = innerShrink === Infinity ? [] : [orientedRing(waterOutline(bodyIndex, innerShrink), false)]
  return withSurfaceMapping(antipodeMapping, () => capGeometry(outer, holes, SEA_RADIUS + heightAboveSea, WATER_MAX_EDGE))
}

export function farsideWaterSurfaceGeometries(): BufferGeometry[] {
  return bodyIndices().map((index) => ringGeometry(index, 0, Infinity, 0))
}

export function farsideShallowGeometries(): BufferGeometry[] {
  return bodyIndices().flatMap((index) => [
    paintedGeometry(ringGeometry(index, 0, SHALLOW_OUTER_WIDTH, 0.02), new Color('#66bab5')),
    paintedGeometry(ringGeometry(index, 0, SHALLOW_INNER_WIDTH, 0.035), new Color('#8fd5c6')),
  ])
}

export function farsideFoamGeometries(): BufferGeometry[] {
  return bodyIndices().map((index) => ringGeometry(index, FOAM_NEAR_WIDTH, FOAM_FAR_WIDTH, 0.05))
}
