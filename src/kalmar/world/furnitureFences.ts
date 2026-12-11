import { asEntity } from './sceneEntities'
import { Color } from 'three'
import { createSeededRandom } from '../../world/seededRandom'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { lathe } from '../buildings/primitives'
import { box, seedFromPoint, segmentSpace, type LocalSpace } from './propShapes'

export type FenceStyle = 'picket' | 'wood' | 'stone' | 'iron'

interface FenceSegment {
  structure: TriangleSoup
  space: LocalSpace
  length: number
  includeStart: boolean
  seed: number
}

const PICKET_WHITE = new Color('#f7f4ea')
const PICKET_RAIL = new Color('#e3dccb')
const WOOD_POST = new Color('#6b4a33')
const WOOD_POST_CAP = new Color('#5a3d2a')
const WOOD_RAILS = [new Color('#a37650'), new Color('#9a6e49'), new Color('#ad805a')]
const STONE_COLORS = ['#9a9a94', '#aaa8a0', '#8b8c88', '#b5b1a5', '#a09d96'].map((hex) => new Color(hex))
const STONE_BASE = new Color('#7d7e7a')
const IRON = new Color('#2f353b')
const PICKET_SPACING = 0.3
const PICKET_HALF_WIDTH = 0.05
const PICKET_HALF_DEPTH = 0.018
const PICKET_SHOULDER = 0.56
const PICKET_TIP = 0.66
const WOOD_POST_SPACING = 0.7
const IRON_BAR_SPACING = 0.35

function evenDistances(length: number, spacing: number, includeStart: boolean) {
  const count = Math.max(1, Math.round(length / spacing))
  const distances = Array.from({ length: count + 1 }, (_, step) => (step / count) * length)
  if (includeStart) return distances
  return distances.slice(1)
}

function addRail(segment: FenceSegment, across: number, bottom: number, top: number, halfWidth: number, color: Color) {
  box(segment.structure, segment.space, { along: segment.length / 2, across, halfLength: segment.length / 2, halfWidth, bottom, top }, color)
}

function addPointedPicket(segment: FenceSegment, along: number) {
  const { structure, space } = segment
  box(structure, space, { along, across: 0, halfLength: PICKET_HALF_WIDTH, halfWidth: PICKET_HALF_DEPTH, bottom: 0, top: PICKET_SHOULDER }, PICKET_WHITE)
  const tip = space.position(along, 0, PICKET_TIP)
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([alongSign, acrossSign]) => space.position(along + alongSign * PICKET_HALF_WIDTH, acrossSign * PICKET_HALF_DEPTH, PICKET_SHOULDER))
  corners.forEach((corner, index) => {
    const next = corners[(index + 1) % corners.length]
    const facing = corner
      .clone()
      .add(next)
      .multiplyScalar(0.5)
      .sub(space.position(along, 0, PICKET_SHOULDER))
    structure.addFacingTriangle(corner, next, tip, facing, PICKET_WHITE)
  })
}

function addPicketSegment(segment: FenceSegment) {
  addRail(segment, -0.035, 0.12, 0.19, 0.015, PICKET_RAIL)
  addRail(segment, -0.035, 0.4, 0.47, 0.015, PICKET_RAIL)
  for (const along of evenDistances(segment.length, PICKET_SPACING, segment.includeStart)) addPointedPicket(segment, along)
}

function addWoodPost(segment: FenceSegment, along: number) {
  const { structure, space } = segment
  box(structure, space, { along, across: 0, halfLength: 0.045, halfWidth: 0.045, bottom: 0, top: 0.66 }, WOOD_POST)
  lathe(
    structure,
    space.point(along, 0),
    [
      { radius: 0.064, height: 0.66 },
      { radius: 0.064, height: 0.69 },
      { radius: 0, height: 0.76 },
    ],
    4,
    WOOD_POST_CAP,
    Math.PI / 4,
  )
}

function addWoodSegment(segment: FenceSegment) {
  const random = createSeededRandom(segment.seed)
  for (const [bottom, top] of [
    [0.16, 0.24],
    [0.33, 0.42],
    [0.5, 0.59],
  ]) {
    const sag = random.range(-0.012, 0.012)
    addRail(segment, 0.05, bottom + sag, top + sag, 0.022, random.pick(WOOD_RAILS))
  }
  for (const along of evenDistances(segment.length, WOOD_POST_SPACING, segment.includeStart)) addWoodPost(segment, along)
}

function addStoneCourse(segment: FenceSegment, random: ReturnType<typeof createSeededRandom>, bottom: number, halfWidth: number, isCapping: boolean) {
  let along = 0
  while (along < segment.length - 0.02) {
    const slabLength = Math.min(random.range(0.18, 0.34), segment.length - along)
    const top = bottom + (isCapping ? random.range(0.07, 0.11) : random.range(0.08, 0.12))
    const width = isCapping ? halfWidth + 0.015 : halfWidth - random.range(0, 0.02)
    box(
      segment.structure,
      segment.space,
      { along: along + slabLength / 2, across: random.range(-0.01, 0.01), halfLength: slabLength / 2 - 0.006, halfWidth: width, bottom, top },
      random.pick(STONE_COLORS),
    )
    along += slabLength
  }
}

function addStoneSegment(segment: FenceSegment) {
  const random = createSeededRandom(segment.seed)
  addRail(segment, 0, 0, 0.12, 0.17, STONE_BASE)
  addStoneCourse(segment, random, 0.1, 0.16, false)
  addStoneCourse(segment, random, 0.2, 0.145, false)
  addStoneCourse(segment, random, 0.3, 0.13, false)
  addStoneCourse(segment, random, 0.4, 0.13, true)
}

function addIronBar(segment: FenceSegment, along: number) {
  const { structure, space } = segment
  box(structure, space, { along, across: 0, halfLength: 0.011, halfWidth: 0.011, bottom: 0, top: 0.78 }, IRON)
  lathe(
    structure,
    space.point(along, 0),
    [
      { radius: 0.028, height: 0.78 },
      { radius: 0, height: 0.86 },
    ],
    4,
    IRON,
    Math.PI / 4,
  )
}

function addIronPost(segment: FenceSegment, along: number) {
  const { structure, space } = segment
  box(structure, space, { along, across: 0, halfLength: 0.032, halfWidth: 0.032, bottom: 0, top: 0.86 }, IRON)
  lathe(
    structure,
    space.point(along, 0),
    [
      { radius: 0.045, height: 0.86 },
      { radius: 0.045, height: 0.88 },
      { radius: 0.02, height: 0.9 },
      { radius: 0.04, height: 0.93 },
      { radius: 0.03, height: 0.97 },
      { radius: 0, height: 0.99 },
    ],
    6,
    IRON,
  )
}

function addIronSegment(segment: FenceSegment) {
  addRail(segment, 0, 0.66, 0.7, 0.016, IRON)
  addRail(segment, 0, 0.12, 0.16, 0.016, IRON)
  evenDistances(segment.length, IRON_BAR_SPACING / 2, segment.includeStart).forEach((along, index) => {
    const isPost = index % 4 === (segment.includeStart ? 0 : 3)
    if (isPost) return addIronPost(segment, along)
    addIronBar(segment, along)
  })
}

const SEGMENT_BUILDERS: Record<FenceStyle, (segment: FenceSegment) => void> = {
  picket: addPicketSegment,
  wood: addWoodSegment,
  stone: addStoneSegment,
  iron: addIronSegment,
}

export function addFence(structure: TriangleSoup, points: UnitPoint[], style: FenceStyle) {
  asEntity('fence', () => {
    for (let index = 0; index < points.length - 1; index++) {
      const { length, space } = segmentSpace(points[index], points[index + 1])
      if (length < 0.05) continue
      SEGMENT_BUILDERS[style]({ structure, space, length, includeStart: index === 0, seed: seedFromPoint(points[index]) })
    }
  })
}
