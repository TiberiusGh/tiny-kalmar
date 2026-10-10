import { Color } from 'three'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBoat } from '../../furniture'
import type { WaterBodyDefinition } from '../../pocketKit'

export const CASTLE_CENTRE: UnitPoint = [0, 0.3]
export const MOAT_RADIUS = 1.5
export const MOAT_HALF_EAST_WEST = 6.6
const MOAT_HALF_NORTH_SOUTH = 7.3
const MOAT_SQUARENESS = 3.2
const MOAT_POINT_COUNT = 16

function superellipseCoordinate(angle: number, halfSize: number) {
  return Math.sign(angle) * halfSize * Math.abs(angle) ** (2 / MOAT_SQUARENESS)
}

function moatPoint(index: number): UnitPoint {
  const angle = (index / MOAT_POINT_COUNT) * Math.PI * 2
  return [
    CASTLE_CENTRE[0] + superellipseCoordinate(Math.cos(angle), MOAT_HALF_EAST_WEST),
    CASTLE_CENTRE[1] + superellipseCoordinate(Math.sin(angle), MOAT_HALF_NORTH_SOUTH),
  ]
}

export const moatWaterBody: WaterBodyDefinition = {
  points: Array.from({ length: MOAT_POINT_COUNT }, (_, index) => moatPoint(index)),
  radii: Array.from({ length: MOAT_POINT_COUNT }, () => MOAT_RADIUS),
  closed: true,
}

const BOATS: { point: UnitPoint; heading: number; length: number; hullColor: Color }[] = [
  { point: [CASTLE_CENTRE[0], CASTLE_CENTRE[1] - MOAT_HALF_NORTH_SOUTH], heading: 0, length: 1.3, hullColor: new Color('#c8553d') },
  { point: [CASTLE_CENTRE[0] + MOAT_HALF_EAST_WEST, CASTLE_CENTRE[1] - 1.5], heading: 90, length: 1.2, hullColor: new Color('#3f6fa8') },
  { point: [CASTLE_CENTRE[0] + 2.5, CASTLE_CENTRE[1] + MOAT_HALF_NORTH_SOUTH - 0.2], heading: 0, length: 1.2, hullColor: new Color('#e8c35a') },
]

export function addMoatBoats(structure: TriangleSoup) {
  BOATS.forEach(({ point, heading, length, hullColor }) => addBoat(structure, point, heading, length, hullColor))
}
