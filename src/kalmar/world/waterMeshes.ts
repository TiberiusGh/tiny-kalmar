import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import { createSeededRandom, type SeededRandom } from '../../world/seededRandom'
import { paintedGeometry } from '../meshParts'
import { SEA_RADIUS } from '../projection'
import { capGeometry, orientedRing, ribbonGeometry, type UnitPoint } from '../sphericalGeometry'
import { tangentFrameMapping, withSurfaceMapping } from '../surfaceMapping'
import { shoreAt, waterChains, waterOutline, type WaterChain } from './water'

const WATER_MAX_EDGE = 2.2
const SHALLOW_OUTER_WIDTH = 1.7
const SHALLOW_INNER_WIDTH = 0.8
const FOAM_NEAR_WIDTH = 0.85
const FOAM_FAR_WIDTH = 1.2
const FULL_BAND_RADIUS = 5
const SHALLOW_DEEP_COLOR = new Color('#66bab5')
const SHALLOW_LIGHT_COLOR = new Color('#8fd5c6')
const WAVE_BAND_DISTANCES = [1.9, 3.1]
const WAVE_BAND_MARGIN = 0.6
const WAVE_BAND_WIDTH = 0.09
const WAVE_BAND_HEIGHT = 0.03
const WAVE_RESAMPLE_SPACING = 0.35
const WAVE_DASH_STEPS = { shortest: 2, longest: 5 }
const WAVE_GAP_STEPS = { shortest: 3, longest: 7 }
const WAVE_SEED = 811
const SPARKLE_DENSITY = 0.4
const SPARKLE_SHORE_CLEARANCE = 0.9
const SPARKLE_HEIGHT = 0.035
const SPARKLE_SIZE = { smallest: 0.04, largest: 0.085 }
const SPARKLE_STRETCH = 2.4
const SPARKLE_SEED = 823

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

const SHORE_BAND_SLACK = 0.25

function triangleDepthInWater(positions: ArrayLike<number>, firstVertex: number) {
  const centroid = new Vector3()
  for (let corner = 0; corner < 3; corner++)
    centroid.add(new Vector3(positions[(firstVertex + corner) * 3], positions[(firstVertex + corner) * 3 + 1], positions[(firstVertex + corner) * 3 + 2]))
  const shore = shoreAt(centroid.normalize())
  if (!shore || !shore.isWater) return 0
  return shore.shoreDistance
}

function onlyNearRealShore(geometry: BufferGeometry, bandWidth: number) {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  const positions = flat.getAttribute('position').array
  const kept: number[] = []
  for (let vertex = 0; vertex < positions.length / 3; vertex += 3) {
    if (triangleDepthInWater(positions, vertex) > bandWidth + SHORE_BAND_SLACK) continue
    for (let value = vertex * 3; value < (vertex + 3) * 3; value++) kept.push(positions[value])
  }
  const filtered = new BufferGeometry()
  filtered.setAttribute('position', new Float32BufferAttribute(kept, 3))
  filtered.computeVertexNormals()
  return filtered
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
      ...bandGeometries(chain, 0, SHALLOW_OUTER_WIDTH * scale, 0.02).map((geometry) =>
        paintedGeometry(onlyNearRealShore(geometry, SHALLOW_OUTER_WIDTH * scale), SHALLOW_DEEP_COLOR),
      ),
      ...bandGeometries(chain, 0, SHALLOW_INNER_WIDTH * scale, 0.035).map((geometry) =>
        paintedGeometry(onlyNearRealShore(geometry, SHALLOW_INNER_WIDTH * scale), SHALLOW_LIGHT_COLOR),
      ),
    ]
  })
}

export function foamGeometries(): BufferGeometry[] {
  return waterChains.flatMap((chain) => {
    const scale = bandScale(chain)
    return bandGeometries(chain, FOAM_NEAR_WIDTH * scale, FOAM_FAR_WIDTH * scale, 0.05).map((geometry) => onlyNearRealShore(geometry, FOAM_FAR_WIDTH * scale))
  })
}

function averageRadius(chain: WaterChain) {
  return chain.radii.reduce((total, radius) => total + radius, 0) / chain.radii.length
}

function resampledRing(ring: UnitPoint[]) {
  return ring.flatMap((start, index) => {
    const end = ring[(index + 1) % ring.length]
    const steps = Math.max(1, Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) / WAVE_RESAMPLE_SPACING))
    return Array.from({ length: steps }, (_, step): UnitPoint => [
      start[0] + ((end[0] - start[0]) * step) / steps,
      start[1] + ((end[1] - start[1]) * step) / steps,
    ])
  })
}

function dashesAlong(ring: UnitPoint[], random: SeededRandom) {
  const points = resampledRing(ring)
  const dashes: UnitPoint[][] = []
  let start = random.integer(0, WAVE_GAP_STEPS.longest)
  while (start < points.length - WAVE_DASH_STEPS.shortest) {
    const length = random.integer(WAVE_DASH_STEPS.shortest, WAVE_DASH_STEPS.longest)
    dashes.push(points.slice(start, Math.min(points.length, start + length + 1)))
    start += length + random.integer(WAVE_GAP_STEPS.shortest, WAVE_GAP_STEPS.longest)
  }
  return dashes
}

function waveBandsOf(chain: WaterChain, random: SeededRandom) {
  const narrowest = Math.min(...chain.radii)
  return WAVE_BAND_DISTANCES.filter((distance) => narrowest > distance + WAVE_BAND_MARGIN).flatMap((distance) =>
    waterOutline(chain, distance).rings.flatMap((ring) =>
      dashesAlong(ring, random).map((dash) =>
        onlyNearRealShore(
          withSurfaceMapping(tangentFrameMapping(chain.axes), () =>
            ribbonGeometry(dash, WAVE_BAND_WIDTH, SEA_RADIUS + WAVE_BAND_HEIGHT, WAVE_RESAMPLE_SPACING),
          ),
          distance,
        ),
      ),
    ),
  )
}

export function waveBandGeometries(): BufferGeometry[] {
  const random = createSeededRandom(WAVE_SEED)
  return waterChains.flatMap((chain) => waveBandsOf(chain, random))
}

function tangentBasis(up: Vector3, angle: number) {
  const reference = Math.abs(up.y) > 0.99 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
  const east = new Vector3().crossVectors(reference, up).normalize()
  const north = new Vector3().crossVectors(up, east)
  const along = east.clone().multiplyScalar(Math.cos(angle)).addScaledVector(north, Math.sin(angle))
  return { along, across: new Vector3().crossVectors(up, along) }
}

function sparkleCorners(direction: Vector3, size: number, angle: number) {
  const centre = direction.clone().multiplyScalar(SEA_RADIUS + SPARKLE_HEIGHT)
  const { along, across } = tangentBasis(direction, angle)
  const front = centre.clone().addScaledVector(along, size * SPARKLE_STRETCH)
  const back = centre.clone().addScaledVector(along, -size * SPARKLE_STRETCH)
  const left = centre.clone().addScaledVector(across, size)
  const right = centre.clone().addScaledVector(across, -size)
  return [front, left, back, front, back, right]
}

function sparkleDirection(chain: WaterChain, random: SeededRandom) {
  const index = random.integer(0, chain.directions.length - 1)
  const reach = chain.radii[index] * Math.sqrt(random.next())
  return tangentOffsetDirection(chain.directions[index], random.range(0, Math.PI * 2), reach)
}

function tangentOffsetDirection(direction: Vector3, angle: number, distance: number) {
  const { along } = tangentBasis(direction, angle)
  return direction
    .clone()
    .addScaledVector(along, distance / SEA_RADIUS)
    .normalize()
}

function isOpenWater(direction: Vector3) {
  const shore = shoreAt(direction)
  return shore !== null && shore.isWater && shore.shoreDistance > SPARKLE_SHORE_CLEARANCE
}

function sparkleDirectionsOf(chain: WaterChain, random: SeededRandom) {
  const attempts = Math.round(chain.directions.length * averageRadius(chain) * SPARKLE_DENSITY * 4)
  return Array.from({ length: attempts }, () => sparkleDirection(chain, random)).filter(isOpenWater)
}

function facingUp(corners: Vector3[]) {
  for (let start = 0; start < corners.length; start += 3) {
    const normal = corners[start + 1]
      .clone()
      .sub(corners[start])
      .cross(corners[start + 2].clone().sub(corners[start]))
    if (normal.dot(corners[start]) < 0) [corners[start + 1], corners[start + 2]] = [corners[start + 2], corners[start + 1]]
  }
  return corners
}

export function sparkleGeometries(groupCount: number): BufferGeometry[] {
  const random = createSeededRandom(SPARKLE_SEED)
  const groups: Vector3[][] = Array.from({ length: groupCount }, () => [])
  waterChains
    .flatMap((chain) => sparkleDirectionsOf(chain, random))
    .forEach((direction, index) => {
      const size = random.range(SPARKLE_SIZE.smallest, SPARKLE_SIZE.largest)
      groups[index % groupCount].push(...facingUp(sparkleCorners(direction, size, random.range(0, Math.PI))))
    })
  return groups.map((corners) => {
    const geometry = new BufferGeometry()
    geometry.setAttribute(
      'position',
      new Float32BufferAttribute(
        corners.flatMap((corner) => corner.toArray()),
        3,
      ),
    )
    geometry.computeVertexNormals()
    return geometry
  })
}
