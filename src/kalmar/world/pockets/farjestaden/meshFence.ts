import { Color } from 'three'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { box, rod, segmentSpace } from '../../propShapes'
import { asEntity } from '../../sceneEntities'

const BASE_HEIGHT = 0.22
const POST_SPACING = 0.9
const BAR_SPACING = 0.13
const BAR_RADIUS = 0.012

const COLORS = {
  base: new Color('#8b8c88'),
  post: new Color('#2f4a3a'),
  bar: new Color('#5d7466'),
}

function evenDistances(length: number, spacing: number) {
  const count = Math.max(1, Math.round(length / spacing))
  return Array.from({ length: count + 1 }, (_, step) => (step / count) * length)
}

function addSegment(structure: TriangleSoup, start: UnitPoint, end: UnitPoint, height: number) {
  const { length, space } = segmentSpace(start, end)
  box(structure, space, { along: length / 2, across: 0, halfLength: length / 2, halfWidth: 0.07, bottom: 0, top: BASE_HEIGHT }, COLORS.base)
  box(structure, space, { along: length / 2, across: 0, halfLength: length / 2, halfWidth: 0.035, bottom: height - 0.05, top: height }, COLORS.post)
  for (const along of evenDistances(length, POST_SPACING))
    box(structure, space, { along, across: 0, halfLength: 0.04, halfWidth: 0.04, bottom: BASE_HEIGHT, top: height }, COLORS.post)
  for (const along of evenDistances(length, BAR_SPACING))
    rod(structure, space.position(along, 0, BASE_HEIGHT), space.position(along, 0, height - 0.05), BAR_RADIUS, COLORS.bar, 3)
}

export function addMeshFence(structure: TriangleSoup, outline: UnitPoint[], height: number) {
  asEntity('fence', () => {
    for (let index = 0; index < outline.length - 1; index++) addSegment(structure, outline[index], outline[index + 1], height)
  })
}
