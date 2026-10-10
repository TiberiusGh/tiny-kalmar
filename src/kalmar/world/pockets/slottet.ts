import { addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addBridge } from './slottet/bridge'
import { BRIDGE_NORTH, addCastleIsland } from './slottet/castleIsland'
import { addLibrary } from './slottet/library'
import { addArtMuseum } from './slottet/museum'
import { addStadsparken, pondWaterBody } from './slottet/park'
import { addMoatBoats, moatWaterBody } from './slottet/moat'
import { BRIDGE_APPROACH, LIBRARY_SPUR, RING_LANE } from './slottet/paths'
import { PLACES, walkRoutes } from './slottet/routes'

function addPaths(parts: PocketParts) {
  addLane(parts.details, RING_LANE, 0.7, 'flagstone')
  addLane(parts.details, LIBRARY_SPUR, 0.5, 'flagstone')
  addLane(parts.details, BRIDGE_APPROACH.slice(-2), 0.7, 'flagstone')
}

function build(parts: PocketParts) {
  addCastleIsland(parts)
  addBridge(parts.structure, BRIDGE_NORTH)
  addStadsparken(parts)
  addArtMuseum(parts)
  addLibrary(parts)
  addMoatBoats(parts.structure)
  addPaths(parts)
}

export const slottet: PocketKit = {
  build,
  flatRadius: 13,
  waterBodies: [moatWaterBody, pondWaterBody],
  places: PLACES,
  walkRoutes: walkRoutes(),
}
