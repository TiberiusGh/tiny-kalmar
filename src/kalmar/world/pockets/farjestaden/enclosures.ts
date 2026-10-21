import type { UnitPoint } from '../../../sphericalGeometry'

export interface PenShape {
  centre: UnitPoint
  halfEast: number
  halfNorth: number
}

export const TIGER_PEN: PenShape = { centre: [-3.55, 3.8], halfEast: 0.9, halfNorth: 0.75 }
export const TIGER_START: UnitPoint = [-3.55, 3.8]
export const ZEBRA_PEN: PenShape = { centre: [-3.05, -3.95], halfEast: 1.1, halfNorth: 0.8 }
export const ZEBRA_START: UnitPoint = [-3.05, -3.95]
export const FLAMINGO_POND = { centre: [-1.6, 3.3] as UnitPoint, radius: 0.6 }
export const FLAMINGO_STARTS: UnitPoint[] = [[-1.8, 3.2], [-1.4, 3.4], [-1.55, 3.1]]
export const MONKEY_ISLAND = {
  centre: [-1.75, 5.15] as UnitPoint,
  radius: 0.55,
  moatRadius: 0.72,
  starts: [[-1.75, 5.15], [-1.55, 5.35], [-1.85, 4.9]] as UnitPoint[],
}

export function penOutline({ centre, halfEast, halfNorth }: PenShape): UnitPoint[] {
  return [
    [centre[0] - halfEast, centre[1] - halfNorth], [centre[0] + halfEast, centre[1] - halfNorth],
    [centre[0] + halfEast, centre[1] + halfNorth], [centre[0] - halfEast, centre[1] + halfNorth], [centre[0] - halfEast, centre[1] - halfNorth],
  ]
}
