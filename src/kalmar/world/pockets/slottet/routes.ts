import type { UnitPoint } from '../../../sphericalGeometry'
import { BANDSTAND_TERRACE_ROUTE } from './bandstandTerrace'
import { BRIDGE_APPROACH, BRIDGE_FOOT, ENTRANCES, RING_LANE, STADSPARKEN_LANE_POINT } from './paths'

export const QUEEN_SPOT: UnitPoint = [0.3, -0.85]
const COURTYARD_NORTH_OF_WELL: UnitPoint = [0, 0.9]
export const PLACES: Record<string, UnitPoint> = {
  'Kalmar slott': [QUEEN_SPOT[0] - 1, QUEEN_SPOT[1] + 3],
  Slottsön: [-10, 1.9],
  Stadsparken: [-5.2, -11.2],
}

function ringIndex(point: UnitPoint) {
  return RING_LANE.findIndex((candidate) => candidate[0] === point[0] && candidate[1] === point[1])
}

function ringBetween(from: UnitPoint, to: UnitPoint) {
  const [fromIndex, toIndex] = [ringIndex(from), ringIndex(to)]
  if (fromIndex <= toIndex) return RING_LANE.slice(fromIndex, toIndex + 1)
  return RING_LANE.slice(toIndex, fromIndex + 1).reverse()
}

function routeToCastle(entrance: UnitPoint, destination: UnitPoint): UnitPoint[] {
  return [...ringBetween(entrance, BRIDGE_FOOT), ...BRIDGE_APPROACH.slice(1), destination]
}

function routeToStadsparken(entrance: UnitPoint): UnitPoint[] {
  return [...ringBetween(entrance, STADSPARKEN_LANE_POINT), PLACES.Stadsparken]
}

export function walkRoutes(): UnitPoint[][] {
  const entranceRoutes = Object.values(ENTRANCES).flatMap((entrance) => [
    routeToCastle(entrance, COURTYARD_NORTH_OF_WELL),
    routeToCastle(entrance, PLACES['Kalmar slott']),
    [...ringBetween(entrance, BRIDGE_FOOT), PLACES.Slottsön],
    routeToStadsparken(entrance),
  ])
  return [...entranceRoutes, BANDSTAND_TERRACE_ROUTE]
}
