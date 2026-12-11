import type { UnitPoint } from '../../sphericalGeometry'

export const DESSI_LENGTH = 2.8
export const DESSI_DECK_HEIGHT_ABOVE_SEA = 0.4

export const MAINLAND_ROUTE_POINTS: UnitPoint[] = [
  [3.8, 2.75],
  [3.45, 1.8],
]
export const MAINLAND_QUAY_CENTRE: UnitPoint = [3.8, 5.05]
export const MAINLAND_QUAY_HEADING_DEGREES = 270
export const MAINLAND_QUAY_HALF_SIZE: UnitPoint = [0.55, 0.8]

export const FARJESTADEN_ROUTE_POINTS: UnitPoint[] = [
  [-10, 3.2],
  [-9, 2.7],
  [-8.2, 2.4],
]
export const FARJESTADEN_QUAY_TIP: UnitPoint = [-5.7, 2.2]
export const FARJESTADEN_QUAY_HEADING_DEGREES = 180
export const FARJESTADEN_QUAY_HALF_SIZE: UnitPoint = [0.65, 0.45]
export const FARJESTADEN_LANE: UnitPoint[] = [
  [-5.1, 0.2],
  [-3, 0.2],
  [-2.7, 1],
  [-3.4, 2],
  [-4.5, 2.2],
]

export function pointAlongFrame(centre: UnitPoint, headingDegrees: number, along: number, across: number): UnitPoint {
  const heading = (headingDegrees * Math.PI) / 180
  const alongAxis = [Math.cos(heading), Math.sin(heading)]
  return [centre[0] + alongAxis[0] * along - alongAxis[1] * across, centre[1] + alongAxis[1] * along + alongAxis[0] * across]
}

export function farjestadenQuayCentre(): UnitPoint {
  return pointAlongFrame(FARJESTADEN_QUAY_TIP, FARJESTADEN_QUAY_HEADING_DEGREES, -FARJESTADEN_QUAY_HALF_SIZE[0], 0)
}
