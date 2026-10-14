import type { UnitPoint } from '../../../sphericalGeometry'

export interface PenShape {
  centre: UnitPoint
  halfEast: number
  halfNorth: number
}

export const TIGER_PEN: PenShape = { centre: [-3.6, 4], halfEast: 1.2, halfNorth: 0.9 }
export const TIGER_START: UnitPoint = [-3.6, 4]
export const ZEBRA_PEN: PenShape = { centre: [-4.1, -3.1], halfEast: 1.35, halfNorth: 1.1 }
export const ZEBRA_START: UnitPoint = [-4.1, -3.1]
export const FLAMINGO_POND = { centre: [-1.45, 3.6] as UnitPoint, radius: 0.7 }
export const FLAMINGO_STARTS: UnitPoint[] = [[-1.75, 3.5], [-1.2, 3.85], [-1.2, 3.3]]
