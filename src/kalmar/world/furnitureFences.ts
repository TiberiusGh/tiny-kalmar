import { asEntity } from './sceneEntities'
import { Color } from 'three'
import { createSeededRandom } from '../../world/seededRandom'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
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
const WOOD_RAIL = new Color('#a37650')
const STONE_COLORS = ['#9a9a94', '#aaa8a0', '#8b8c88', '#b5b1a5', '#a09d96'].map((hex) => new Color(hex))
const STONE_BASE = new Color('#7d7e7a')
const IRON = new Color('#2f353b')
const PICKET_SPACING = 0.3
const WOOD_POST_SPACING = 0.7
const IRON_BAR_SPACING = 0.35
const STONE_SPACING = 0.28

function evenDistances(length: number, spacing: number, includeStart: boolean) {
  const count = Math.max(1, Math.round(length / spacing))
  const distances = Array.from({ length: count + 1 }, (_, step) => (step / count) * length)
  if (includeStart) return distances
  return distances.slice(1)
}

function addRail(segment: FenceSegment, across: number, bottom: number, top: number, halfWidth: number, color: Color) {
  box(segment.structure, segment.space, { along: segment.length / 2, across, halfLength: segment.length / 2, halfWidth, bottom, top }, color)
}

function addPicketSegment(segment: FenceSegment) {
  addRail(segment, -0.035, 0.12, 0.2, 0.015, PICKET_RAIL)
  addRail(segment, -0.035, 0.4, 0.48, 0.015, PICKET_RAIL)
  for (const along of evenDistances(segment.length, PICKET_SPACING, segment.includeStart)) {
    box(segment.structure, segment.space, { along, across: 0, halfLength: 0.06, halfWidth: 0.02, bottom: 0, top: 0.62 }, PICKET_WHITE)
  }
}

function addWoodSegment(segment: FenceSegment) {
  addRail(segment, 0, 0.28, 0.37, 0.03, WOOD_RAIL)
  addRail(segment, 0, 0.5, 0.59, 0.03, WOOD_RAIL)
  for (const along of evenDistances(segment.length, WOOD_POST_SPACING, segment.includeStart)) {
    box(segment.structure, segment.space, { along, across: 0, halfLength: 0.05, halfWidth: 0.05, bottom: 0, top: 0.72 }, WOOD_POST)
  }
}

function addStoneSegment(segment: FenceSegment) {
  const random = createSeededRandom(segment.seed)
  addRail(segment, 0, 0, 0.3, 0.17, STONE_BASE)
  for (const along of evenDistances(segment.length, STONE_SPACING, segment.includeStart)) {
    const top = random.range(0.36, 0.52)
    const halfWidth = random.range(0.12, 0.18)
    box(segment.structure, segment.space, { along, across: random.range(-0.03, 0.03), halfLength: random.range(0.11, 0.16), halfWidth, bottom: 0.2, top }, random.pick(STONE_COLORS))
  }
}

function addIronSegment(segment: FenceSegment) {
  addRail(segment, 0, 0.7, 0.76, 0.015, IRON)
  addRail(segment, 0, 0.12, 0.17, 0.015, IRON)
  evenDistances(segment.length, IRON_BAR_SPACING, segment.includeStart).forEach((along, index) => {
    const isPost = index % 2 === (segment.includeStart ? 0 : 1)
    const halfSize = isPost ? 0.03 : 0.012
    const top = isPost ? 0.88 : 0.8
    box(segment.structure, segment.space, { along, across: 0, halfLength: halfSize, halfWidth: halfSize, bottom: 0, top }, IRON)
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

