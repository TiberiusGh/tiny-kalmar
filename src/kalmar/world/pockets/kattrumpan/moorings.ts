import { Color } from 'three'
import { lathe, prism, surfacePoint } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import { addBoat, addJetty, SEA_LEVEL_HEIGHT } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const JETTIES: { start: UnitPoint; end: UnitPoint; halfWidth: number }[] = [
  { start: [-8.4, 1.2], end: [-8.4, -2], halfWidth: 0.45 },
  { start: [-4.4, -7.4], end: [-4.4, -4.2], halfWidth: 0.4 },
  { start: [-1.5, -0.9], end: [-1.5, -3.4], halfWidth: 0.4 },
]

const BOATS: { point: UnitPoint; heading: number; length: number; color: string }[] = [
  { point: [-7.5, -1], heading: 90, length: 1.8, color: '#f3efe4' },
  { point: [-9.5, -1.3], heading: 90, length: 1.6, color: '#c9453b' },
  { point: [-5.9, -2.3], heading: 80, length: 2.2, color: '#f0b93c' },
  { point: [-3.2, -5.2], heading: 0, length: 2, color: '#3d8c8a' },
  { point: [-6.6, -5.1], heading: 20, length: 1.6, color: '#e8803a' },
]

const SAILBOAT = { point: [-10.2, -3.8] as UnitPoint, heading: 0, length: 2.6, hull: '#2f5d8a' }
const MAST_COLOR = new Color('#6b4f3a')
const SAIL_COLOR = new Color('#faf6ea')
const MAST_SEGMENTS = 6

function addSail(parts: PocketParts, boatPoint: UnitPoint) {
  const [east, north] = boatPoint
  const bottomBack = surfacePoint([east - 0.9, north], SEA_LEVEL_HEIGHT + 0.5)
  const bottomFront = surfacePoint([east + 0.1, north], SEA_LEVEL_HEIGHT + 0.5)
  const top = surfacePoint([east, north], SEA_LEVEL_HEIGHT + 2.9)
  parts.structure.addTriangle(bottomBack, bottomFront, top, SAIL_COLOR)
  parts.structure.addTriangle(bottomBack, top, bottomFront, SAIL_COLOR)
}

function addSailboat(parts: PocketParts) {
  addBoat(parts.structure, SAILBOAT.point, SAILBOAT.heading, SAILBOAT.length, new Color(SAILBOAT.hull))
  lathe(parts.structure, SAILBOAT.point, [{ radius: 0.06, height: SEA_LEVEL_HEIGHT }, { radius: 0.04, height: SEA_LEVEL_HEIGHT + 3 }, { radius: 0, height: SEA_LEVEL_HEIGHT + 3.1 }], MAST_SEGMENTS, MAST_COLOR)
  prism(parts.structure, frameAt([SAILBOAT.point[0] - 0.4, SAILBOAT.point[1]], 0.6, 0.04), SEA_LEVEL_HEIGHT + 0.45, SEA_LEVEL_HEIGHT + 0.52, MAST_COLOR, MAST_COLOR)
  addSail(parts, SAILBOAT.point)
}

export function addMoorings(parts: PocketParts) {
  for (const jetty of JETTIES) addJetty(parts.structure, jetty.start, jetty.end, jetty.halfWidth)
  for (const boat of BOATS) addBoat(parts.structure, boat.point, boat.heading, boat.length, new Color(boat.color))
  addSailboat(parts)
}
