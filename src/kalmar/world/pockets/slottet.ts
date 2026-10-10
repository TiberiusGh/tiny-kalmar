import type { UnitPoint } from '../../sphericalGeometry'
import { addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addBridge } from './slottet/bridge'
import { BRIDGE_NORTH, addCastleIsland } from './slottet/castleIsland'
import { addArtMuseum } from './slottet/museum'
import { addStadsparken, pondWaterBody } from './slottet/park'
import { addMoatBoats, moatWaterBody } from './slottet/moat'

const QUEEN_COURTYARD_SPOT: UnitPoint = [0.2, 1.3]
const PLACES: Record<string, UnitPoint> = {
  'Kalmar slott': QUEEN_COURTYARD_SPOT,
  Slottsön: [-3.9, 3.0],
  Stadsparken: [-5.8, -11.6],
}
const BRIDGE_FOOT: UnitPoint = [-10.6, BRIDGE_NORTH]
const LANES: UnitPoint[][] = [
  [[-8.5, 5.7], [-10.3, 3.4], BRIDGE_FOOT],
  [[0, 10.2], [-4, 10.7], [-7.2, 9.3], [-8.5, 5.7]],
  [BRIDGE_FOOT, [-11, -3], [-10.2, -7], [-7.5, -10], [-3, -10.1], [2, -10], [5, -9.2], [6.4, -8]],
  [[6.4, -8], [8.6, -8.2], [9.4, -6.6], [9.4, -5]],
]

function addPaths(parts: PocketParts) {
  LANES.forEach((points) => addLane(parts.details, points, 0.7, 'flagstone'))
}

function build(parts: PocketParts) {
  addCastleIsland(parts)
  addBridge(parts.structure, BRIDGE_NORTH)
  addStadsparken(parts)
  addArtMuseum(parts)
  addMoatBoats(parts.structure)
  addPaths(parts)
}

export const slottet: PocketKit = { build, flatRadius: 13, waterBodies: [moatWaterBody, pondWaterBody], places: PLACES }
