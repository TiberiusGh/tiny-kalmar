import type { UnitPoint } from '../../sphericalGeometry'
import type { PocketKit, PocketParts } from '../pocketKit'
import { BASIN_POINTS, BASIN_RADII } from './kattrumpan/basin'
import { addCustomsHouse } from './kattrumpan/customsHouse'
import { addFishingQuarter } from './kattrumpan/fishingQuarter'
import { addMoorings } from './kattrumpan/moorings'
import { addPromenade } from './kattrumpan/promenade'
import { addQuay } from './kattrumpan/quay'
import { RAISED_QUAY_ROUTE, addRaisedQuay } from './kattrumpan/raisedQuay'
import { addSteamMill } from './kattrumpan/steamMill'

const places: Record<string, UnitPoint> = { Kajen: [-1.2, -7.6], Tullhuset: [-3.5, 1.8] }

const walkRoutes: UnitPoint[][] = [
  [
    [0, 9.3],
    [0, 4.5],
    [0, 0],
  ],
  [
    [9, 2.4],
    [6.4, 0.9],
    [3, 0.8],
    [0, 0],
  ],
  [
    [-8.8, 3.1],
    [-6, 1.8],
    [-3.5, 1.7],
    [0, 0.4],
    [0, 0],
  ],
  [
    [-6.7, -6.6],
    [-4, -4.2],
    [-1.5, -1.5],
    [0, 0],
  ],
  [
    [6.2, -7],
    [6, -5.2],
    [3.6, -4],
    [1.5, -1.5],
    [0, 0],
  ],
  [
    [0, 0],
    [-1.5, -1.5],
    [-1.2, -4.5],
    [-1.2, -7.6],
  ],
  [
    [0, 0.4],
    [-3.5, 1.7],
  ],
  RAISED_QUAY_ROUTE,
]

function build(parts: PocketParts) {
  addQuay(parts)
  addRaisedQuay(parts)
  addMoorings(parts)
  addCustomsHouse(parts)
  addSteamMill(parts)
  addFishingQuarter(parts)
  addPromenade(parts)
}

export const kattrumpan: PocketKit = {
  build,
  flatRadius: 11,
  waterBodies: [{ points: BASIN_POINTS, radii: BASIN_RADII }],
  places,
  walkRoutes,
}
