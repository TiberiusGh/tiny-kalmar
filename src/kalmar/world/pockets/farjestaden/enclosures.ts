import type { UnitPoint } from '../../../sphericalGeometry'

export interface PenShape {
  centre: UnitPoint
  halfEast: number
  halfNorth: number
}

export interface Boulder {
  point: UnitPoint
  radius: number
  height: number
}

export interface Log {
  start: UnitPoint
  end: UnitPoint
  radius: number
}

export const TIGER_PEN: PenShape = { centre: [-2.9, 3.85], halfEast: 1.2, halfNorth: 1.1 }
export const TIGER_START: UnitPoint = [-2.9, 3.85]
export const TIGER_ROCKS: Boulder[] = [
  { point: [-3.82, 4.72], radius: 0.15, height: 0.26 },
  { point: [-3.38, 4.72], radius: 0.13, height: 0.2 },
  { point: [-2.05, 2.99], radius: 0.15, height: 0.22 },
]
export const TIGER_LOG: Log = { start: [-3.08, 4.75], end: [-2.5, 4.76], radius: 0.08 }
export const TIGER_POOL = { centre: [-3.5, 3.2] as UnitPoint, radius: 0.3 }

export const ZEBRA_PEN: PenShape = { centre: [2.0, 4.55], halfEast: 1.2, halfNorth: 1.0 }
export const ZEBRA_START: UnitPoint = [1.8, 4.5]
export const ACACIA_TRUNK: UnitPoint = [1.05, 5.3]
export const ZEBRA_TROUGH = { centre: [2.8, 5.3] as UnitPoint, halfLength: 0.28, halfWidth: 0.09 }

export const MONKEY_LAKE = { centre: [-3.45, -3.85] as UnitPoint, waterRadius: 1.1 }
export const MONKEY_ISLAND = {
  centre: [-3.9, -3.85] as UnitPoint,
  baseRadius: 0.5,
  topRadius: 0.43,
  topHeight: 0.3,
  deadTree: [-4.12, -3.77] as UnitPoint,
  starts: [
    [-3.7, -4.0],
    [-3.85, -3.6],
  ] as UnitPoint[],
}
export const FLAMINGO_WADING_SPOTS: UnitPoint[] = [
  [-2.9, -3.85],
  [-3.3, -3.17],
  [-3.3, -4.53],
]

export function penOutline({ centre, halfEast, halfNorth }: PenShape): UnitPoint[] {
  return [
    [centre[0] - halfEast, centre[1] - halfNorth],
    [centre[0] + halfEast, centre[1] - halfNorth],
    [centre[0] + halfEast, centre[1] + halfNorth],
    [centre[0] - halfEast, centre[1] + halfNorth],
    [centre[0] - halfEast, centre[1] - halfNorth],
  ]
}
