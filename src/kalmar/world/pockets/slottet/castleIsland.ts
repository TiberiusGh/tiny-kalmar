import { addCastle } from '../../../buildings/castle'
import { castleFootprints } from '../../../buildings/footprints'
import { hallContainment } from '../../../buildings/castleHall'
import { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'
import { CASTLE_CENTRE } from './moat'

const CASTLE_HALF_EAST_WEST = 3.7
const CASTLE_HALF_NORTH_SOUTH = 4.6
export const CASTLE_WEST_FACE = CASTLE_CENTRE[0] - CASTLE_HALF_EAST_WEST + 0.1
export const GATE_POINT: UnitPoint = [CASTLE_CENTRE[0] - CASTLE_HALF_EAST_WEST + 0.1, CASTLE_CENTRE[1]]
export const BRIDGE_NORTH = CASTLE_CENTRE[1]
const HALL_POINT: UnitPoint = [CASTLE_CENTRE[0], CASTLE_CENTRE[1] + CASTLE_HALF_NORTH_SOUTH]

function castleOutline(): UnitPoint[] {
  const [east, north] = CASTLE_CENTRE
  return [
    [east - CASTLE_HALF_EAST_WEST, north - CASTLE_HALF_NORTH_SOUTH],
    [east - CASTLE_HALF_EAST_WEST, north + CASTLE_HALF_NORTH_SOUTH],
    [east + CASTLE_HALF_EAST_WEST, north + CASTLE_HALF_NORTH_SOUTH],
    [east + CASTLE_HALF_EAST_WEST, north - CASTLE_HALF_NORTH_SOUTH],
  ]
}

export function addCastleIsland(parts: PocketParts) {
  const hallRoof = new TriangleSoup()
  const layout = addCastle(parts.structure, parts.details, hallRoof, castleOutline(), { gatePoint: GATE_POINT, hallPoint: HALL_POINT })
  parts.interiorRoofs.push({ roof: hallRoof, containsDirection: hallContainment(layout.hall.frame) })
  parts.footprints.push(...castleFootprints(layout))
}
