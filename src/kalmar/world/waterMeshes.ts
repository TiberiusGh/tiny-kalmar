import { Color, type BufferGeometry } from 'three'
import { paintedGeometry } from '../meshParts'
import { SEA_RADIUS } from '../projection'
import { capGeometry, orientedRing, type UnitPoint } from '../sphericalGeometry'
import { tangentFrameMapping, withSurfaceMapping } from '../surfaceMapping'
import { waterChains, waterOutline, type WaterChain } from './water'

const WATER_MAX_EDGE = 2.2
const SHALLOW_OUTER_WIDTH = 1.7
const SHALLOW_INNER_WIDTH = 0.8
const FOAM_NEAR_WIDTH = 0.85
const FOAM_FAR_WIDTH = 1.2
const FULL_BAND_RADIUS = 5
const SHALLOW_DEEP_COLOR = new Color('#66bab5')
const SHALLOW_LIGHT_COLOR = new Color('#8fd5c6')

function ringArea(ring: UnitPoint[]) {
  let total = 0
  for (let index = 0; index < ring.length; index++) {
    const next = ring[(index + 1) % ring.length]
    total += ring[index][0] * next[1] - next[0] * ring[index][1]
  }
  return Math.abs(total / 2)
}

function outerAndInner(rings: UnitPoint[][]) {
  const sorted = [...rings].sort((first, second) => ringArea(second) - ringArea(first))
  return { outer: sorted[0], inner: sorted[1] }
}

function capInChainFrame(chain: WaterChain, outer: UnitPoint[], hole: UnitPoint[] | undefined, heightAboveSea: number) {
  const holes = hole ? [orientedRing(hole, false)] : []
  return withSurfaceMapping(tangentFrameMapping(chain.axes), () => capGeometry(orientedRing(outer, true), holes, SEA_RADIUS + heightAboveSea, WATER_MAX_EDGE))
}

function surfaceGeometry(chain: WaterChain) {
  const { outer, inner } = outerAndInner(waterOutline(chain, 0).rings)
  return capInChainFrame(chain, outer, inner, 0)
}

function bandGeometries(chain: WaterChain, nearShrink: number, farShrink: number, heightAboveSea: number) {
  const near = outerAndInner(waterOutline(chain, nearShrink).rings)
  const far = outerAndInner(waterOutline(chain, farShrink).rings)
  const outerBand = capInChainFrame(chain, near.outer, far.outer, heightAboveSea)
  if (!near.inner || !far.inner) return [outerBand]
  return [outerBand, capInChainFrame(chain, far.inner, near.inner, heightAboveSea)]
}

export function waterSurfaceGeometries(): BufferGeometry[] {
  return waterChains.map(surfaceGeometry)
}

function bandScale(chain: WaterChain) {
  const averageRadius = chain.radii.reduce((total, radius) => total + radius, 0) / chain.radii.length
  return Math.min(1, averageRadius / FULL_BAND_RADIUS)
}

export function shallowGeometries(): BufferGeometry[] {
  return waterChains.flatMap((chain) => {
    const scale = bandScale(chain)
    return [
      ...bandGeometries(chain, 0, SHALLOW_OUTER_WIDTH * scale, 0.02).map((geometry) => paintedGeometry(geometry, SHALLOW_DEEP_COLOR)),
      ...bandGeometries(chain, 0, SHALLOW_INNER_WIDTH * scale, 0.035).map((geometry) => paintedGeometry(geometry, SHALLOW_LIGHT_COLOR)),
    ]
  })
}

export function foamGeometries(): BufferGeometry[] {
  return waterChains.flatMap((chain) => {
    const scale = bandScale(chain)
    return bandGeometries(chain, FOAM_NEAR_WIDTH * scale, FOAM_FAR_WIDTH * scale, 0.05)
  })
}
