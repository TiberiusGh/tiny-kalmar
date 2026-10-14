import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { prism, pyramidRoof } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addDiscPad, frameAt, LAWN_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

export const FORT_RADIUS = 2.7
const WALL_SEGMENTS = 24
const WALL_HALF_THICKNESS = 0.2
const WALL_HEIGHT = 0.85
const GATE_SEGMENT_INDICES = [5, 6]
const HUT_WALL_HEIGHT = 0.4
const HUT_ROOF_RISE = 0.45
const HUTS: { centre: UnitPoint; halfLength: number; halfWidth: number; heading: number }[] = [
  { centre: [-1.5, 1.3], halfLength: 0.4, halfWidth: 0.3, heading: 20 },
  { centre: [1.5, 1.3], halfLength: 0.4, halfWidth: 0.3, heading: -20 },
  { centre: [-1.8, -0.3], halfLength: 0.35, halfWidth: 0.3, heading: 90 },
  { centre: [1.8, -0.3], halfLength: 0.35, halfWidth: 0.3, heading: 90 },
  { centre: [-1.2, -1.5], halfLength: 0.4, halfWidth: 0.3, heading: 55 },
  { centre: [1.2, -1.5], halfLength: 0.4, halfWidth: 0.3, heading: -55 },
  { centre: [0, -1.7], halfLength: 0.4, halfWidth: 0.3, heading: 0 },
]

const COLORS = {
  wall: new Color('#a38b72'),
  hutWall: new Color('#8a7550'),
  thatch: new Color('#6b7a45'),
  ground: new Color('#cdc59a'),
}

function addWallSegment(parts: PocketParts, index: number) {
  asEntity('wall', () => {
    if (GATE_SEGMENT_INDICES.includes(index)) return
    const angle = ((index + 0.5) / WALL_SEGMENTS) * Math.PI * 2
    const chordHalfLength = FORT_RADIUS * Math.sin(Math.PI / WALL_SEGMENTS) + 0.02
    const centre: UnitPoint = [Math.cos(angle) * FORT_RADIUS, Math.sin(angle) * FORT_RADIUS]
    const heading = (angle * 180) / Math.PI + 90
    prism(parts.structure, frameAt(centre, chordHalfLength, WALL_HALF_THICKNESS, heading), -0.05, WALL_HEIGHT, COLORS.wall, COLORS.wall)
  })
}

function addHut(parts: PocketParts, hut: (typeof HUTS)[number]) {
  asEntity('building', () => {
    const frame = frameAt(hut.centre, hut.halfLength, hut.halfWidth, hut.heading)
    prism(parts.structure, frame, -0.05, HUT_WALL_HEIGHT, COLORS.hutWall, COLORS.hutWall)
    pyramidRoof(parts.structure, rectangleRing(frame), HUT_WALL_HEIGHT, HUT_ROOF_RISE, 0.08, COLORS.thatch)
    parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
  })
}

export function addRingFort(parts: PocketParts) {
  addDiscPad(parts.details, [0, 0], FORT_RADIUS, LAWN_LIFT, COLORS.ground)
  for (let index = 0; index < WALL_SEGMENTS; index++) addWallSegment(parts, index)
  for (const hut of HUTS) addHut(parts, hut)
}
