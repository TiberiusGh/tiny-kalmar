import { Color, Vector3 } from 'three'
import { circleRing, outsetRing, rectangleRing } from '../buildings/orientedFrame'
import { lathe, surfacePoint } from '../buildings/primitives'
import { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { surfaceDirection, withSurfaceMapping } from '../surfaceMapping'
import { createSeededRandom, type SeededRandom } from '../../world/seededRandom'
import { placementMapping } from './globe'
import { isGreenGround, type PocketGround } from './groundCover'
import type { PavedArea } from './pavedAreas'
import { isUnderWildRock } from './wilds'

const EDGE_COVER_SEED = 4417
const BUILDING_OFFSET = 0.22
const PAVING_OFFSET = 0.16
const SPACING_ALONG_EDGE = 0.75
const SPACING_JITTER = 0.3
const SKIP_CHANCE = 0.3
const DISC_SEGMENT_COUNT = 16
const GRASS_COLORS = [new Color('#7fb069'), new Color('#6a9f5b'), new Color('#93bd72')]
const SHRUB_COLORS = [new Color('#78a65d'), new Color('#88b266')]
const STALK_COLOR = new Color('#5e8f4f')
const WEED_COLOR = new Color('#a3a85c')
const FLOWER_COLORS = [new Color('#f4f1e6'), new Color('#efe3a0'), new Color('#b9a2d8')]
const FLOWER_CHANCE = 0.18
const SHRUB_CHANCE = 0.14
const NO_LEAN = new Vector3()

type CoverKind = 'tuft' | 'flowerTuft' | 'shrub'

function ringEdges(ring: UnitPoint[]) {
  return ring.map((start, index): [UnitPoint, UnitPoint] => [start, ring[(index + 1) % ring.length]])
}

function pavedAreaRing(area: PavedArea) {
  if (area.shape === 'disc') return circleRing(area.centre, area.radius + PAVING_OFFSET, DISC_SEGMENT_COUNT, 0)
  return outsetRing(rectangleRing(area.frame), PAVING_OFFSET)
}

function buildingRings(ground: PocketGround) {
  return ground.parts.solids.filter((solid) => solid.kind === 'building').map((solid) => outsetRing(rectangleRing(solid.frame), BUILDING_OFFSET))
}

function edgeRings(ground: PocketGround) {
  return [...buildingRings(ground), ...ground.parts.pavedAreas.map(pavedAreaRing)]
}

function pointsAlongEdge(start: UnitPoint, end: UnitPoint, random: SeededRandom): UnitPoint[] {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1])
  const points: UnitPoint[] = []
  for (let distance = random.range(0, SPACING_ALONG_EDGE); distance < length; distance += SPACING_ALONG_EDGE + random.range(-SPACING_JITTER, SPACING_JITTER)) {
    const share = distance / length
    points.push([start[0] + (end[0] - start[0]) * share, start[1] + (end[1] - start[1]) * share])
  }
  return points
}

export function edgeCoverPoints(ground: PocketGround, seed: number): UnitPoint[] {
  const random = createSeededRandom(seed)
  const candidates = edgeRings(ground).flatMap((ring) => ringEdges(ring).flatMap(([start, end]) => pointsAlongEdge(start, end, random)))
  return candidates.filter(() => random.next() > SKIP_CHANCE)
}

function coverKind(random: SeededRandom): CoverKind {
  const roll = random.next()
  if (roll < FLOWER_CHANCE) return 'flowerTuft'
  if (roll < FLOWER_CHANCE + SHRUB_CHANCE) return 'shrub'
  return 'tuft'
}

function sidewaysPair(up: Vector3) {
  const reference = Math.abs(up.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0)
  const firstSide = up.clone().cross(reference).normalize()
  return [firstSide, up.clone().cross(firstSide).normalize()] as const
}

function addCone(soup: TriangleSoup, base: Vector3, up: Vector3, lean: Vector3, radius: number, height: number, color: Color) {
  const [firstSide, secondSide] = sidewaysPair(up)
  const apex = base.clone().addScaledVector(up, height).add(lean)
  const ring = [0, 1, 2].map((corner) => {
    const angle = (corner / 3) * Math.PI * 2
    return base
      .clone()
      .addScaledVector(firstSide, Math.cos(angle) * radius)
      .addScaledVector(secondSide, Math.sin(angle) * radius)
  })
  ring.forEach((corner, index) => soup.addFacingTriangle(corner, ring[(index + 1) % ring.length], apex, corner.clone().sub(base).add(up), color))
}

function addGrassTuft(soup: TriangleSoup, point: UnitPoint, random: SeededRandom, color: Color) {
  const base = surfacePoint(point, 0)
  const up = base.clone().normalize()
  const [firstSide, secondSide] = sidewaysPair(up)
  const bladeCount = random.integer(3, 4)
  for (let blade = 0; blade < bladeCount; blade++) {
    const angle = (blade / bladeCount) * Math.PI * 2 + random.range(0, 1)
    const bladeBase = base
      .clone()
      .addScaledVector(firstSide, Math.cos(angle) * 0.05)
      .addScaledVector(secondSide, Math.sin(angle) * 0.05)
    const lean = firstSide
      .clone()
      .multiplyScalar(Math.cos(angle) * 0.05)
      .addScaledVector(secondSide, Math.sin(angle) * 0.05)
    addCone(soup, bladeBase, up, lean, 0.05, random.range(0.09, 0.15), blade === 0 ? WEED_COLOR : color)
  }
}

function addFlowerHead(soup: TriangleSoup, point: UnitPoint, random: SeededRandom) {
  const base = surfacePoint(point, 0)
  const up = base.clone().normalize()
  const stalkHeight = random.range(0.12, 0.17)
  addCone(soup, base, up, NO_LEAN, 0.03, stalkHeight, STALK_COLOR)
  const headBase = base.addScaledVector(up, stalkHeight)
  const color = random.pick(FLOWER_COLORS)
  addCone(soup, headBase, up, NO_LEAN, 0.055, 0.06, color)
  addCone(soup, headBase, up.clone().negate(), NO_LEAN, 0.055, 0.04, color)
}

function addShrub(soup: TriangleSoup, point: UnitPoint, random: SeededRandom) {
  const radius = random.range(0.12, 0.2)
  const height = random.range(0.14, 0.22)
  const profile = [
    { radius: radius * 0.6, height: -0.03 },
    { radius, height: height * 0.4 },
    { radius: radius * 0.6, height: height * 0.85 },
    { radius: 0, height },
  ]
  lathe(soup, point, profile, 5, random.pick(SHRUB_COLORS), random.range(0, Math.PI))
}

function addCover(soup: TriangleSoup, point: UnitPoint, random: SeededRandom) {
  const kind = coverKind(random)
  if (kind === 'shrub') return addShrub(soup, point, random)
  addGrassTuft(soup, point, random, random.pick(GRASS_COLORS))
  if (kind === 'flowerTuft') addFlowerHead(soup, point, random)
}

export interface EdgeCoverSpot {
  ground: PocketGround
  point: UnitPoint
}

export function edgeCoverSpots(grounds: PocketGround[]): EdgeCoverSpot[] {
  return grounds.flatMap((ground, groundIndex) =>
    withSurfaceMapping(placementMapping(ground.pocket), () =>
      edgeCoverPoints(ground, EDGE_COVER_SEED + groundIndex)
        .filter((point) => {
          const direction = surfaceDirection(point)
          return isGreenGround(direction, grounds) && !isUnderWildRock(direction)
        })
        .map((point) => ({ ground, point })),
    ),
  )
}

export function edgeCoverGeometry(grounds: PocketGround[]) {
  const soup = new TriangleSoup()
  const random = createSeededRandom(EDGE_COVER_SEED)
  for (const { ground, point } of edgeCoverSpots(grounds)) {
    withSurfaceMapping(placementMapping(ground.pocket), () => addCover(soup, point, random))
  }
  return soup.isEmpty() ? null : soup.toGeometry()
}
