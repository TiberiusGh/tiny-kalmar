import type { UnitPoint } from '../../../sphericalGeometry'
import { BRIDGE_NORTH } from './castleIsland'

export const ENTRANCES: Record<string, UnitPoint> = {
  gamlaStan: [0, 11],
  kattrumpan: [-10.3, 4],
  fredriksskans: [-9.1, -6.3],
  arena: [3.4, -10.5],
  ovreStaden: [10.1, 4.5],
}
export const BRIDGE_FOOT: UnitPoint = [-10.9, BRIDGE_NORTH]
export const STADSPARKEN_LANE_POINT: UnitPoint = [-5.2, -9.9]
export const LIBRARY_SPUR: UnitPoint[] = [[10.1, 4.5], [9.4, 6.4], [8.6, 7.5]]

export const RING_LANE: UnitPoint[] = [
  ENTRANCES.gamlaStan, [-3, 10.7], [-6.4, 9.5], [-9.3, 7.2],
  ENTRANCES.kattrumpan, [-10.9, 2.2],
  BRIDGE_FOOT, [-11, -3], [-10.4, -5],
  ENTRANCES.fredriksskans, [-7.6, -8.8],
  STADSPARKEN_LANE_POINT, [0, -9.9],
  ENTRANCES.arena, [6.8, -9.2], [8.9, -6.6], [9.3, -3], [9.4, 0.5], [9.6, 3],
  ENTRANCES.ovreStaden,
]
export const BRIDGE_APPROACH: UnitPoint[] = [BRIDGE_FOOT, [-9.3, BRIDGE_NORTH], [-5.1, BRIDGE_NORTH], [-2, BRIDGE_NORTH]]
