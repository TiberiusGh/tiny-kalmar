import type { UnitPoint } from '../../sphericalGeometry'
import { addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addGateHouse, addGroundFurniture, addSportsGround } from './fredriksskans/yard'

const SLOTTET_ENTRANCE: UnitPoint = [4.4, 4]
const KATTRUMPAN_ENTRANCE: UnitPoint = [-3.4, 4.9]
const STENSO_ENTRANCE: UnitPoint = [0.7, -5.9]
const ENTRANCES = [SLOTTET_ENTRANCE, KATTRUMPAN_ENTRANCE, STENSO_ENTRANCE]
const CENTRE: UnitPoint = [0, 0]
const GATE_CENTRE: UnitPoint = [-3.1, 4.5]
const GATE_TRAVEL_DEGREES = -54.2

function build(parts: PocketParts) {
  addSportsGround(parts)
  for (const entrance of ENTRANCES) addLane(parts.details, [entrance, CENTRE], 1, 'gravel')
  addGateHouse(parts, GATE_CENTRE, GATE_TRAVEL_DEGREES)
  addGroundFurniture(parts)
}

export const fredriksskans: PocketKit = {
  build,
  flatRadius: 7,
  waterBodies: [],
  places: {},
  walkRoutes: ENTRANCES.map((entrance) => [entrance, CENTRE]),
}
