import type { UnitPoint } from '../../sphericalGeometry'
import type { PocketKit, PocketParts } from '../pocketKit'
import { BASIN_POINTS, BASIN_RADII } from './kattrumpan/basin'
import { addCustomsHouse } from './kattrumpan/customsHouse'
import { addFishingQuarter } from './kattrumpan/fishingQuarter'
import { addMoorings } from './kattrumpan/moorings'
import { addPromenade } from './kattrumpan/promenade'
import { addQuay } from './kattrumpan/quay'

const places: Record<string, UnitPoint> = { Kajen: [-5.6, 1.5], Tullhuset: [-3.5, 1.8] }

function build(parts: PocketParts) {
  addQuay(parts)
  addMoorings(parts)
  addCustomsHouse(parts)
  addFishingQuarter(parts)
  addPromenade(parts)
}

export const kattrumpan: PocketKit = {
  build,
  flatRadius: 11,
  waterBodies: [{ points: BASIN_POINTS, radii: BASIN_RADII }],
  places,
}
