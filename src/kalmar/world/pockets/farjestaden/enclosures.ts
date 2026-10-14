import type { UnitPoint } from '../../../sphericalGeometry'

export interface PenShape {
  centre: UnitPoint
  halfEast: number
  halfNorth: number
}

export const TIGER_PEN: PenShape = { centre: [-3.35, 3.8], halfEast: 1.05, halfNorth: 0.75 }
export const TIGER_START: UnitPoint = [-3.35, 3.8]
export const ZEBRA_PEN: PenShape = { centre: [-3.9, -2.95], halfEast: 1.1, halfNorth: 0.95 }
export const ZEBRA_START: UnitPoint = [-3.9, -2.95]
export const FLAMINGO_POND = { centre: [-1.35, 3.6] as UnitPoint, radius: 0.7 }
export const FLAMINGO_STARTS: UnitPoint[] = [[-1.65, 3.5], [-1.1, 3.85], [-1.1, 3.3]]
