import type { UnitPoint } from '../../sphericalGeometry'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addGrounds, ENTRANCE_FROM_ARENA, ENTRANCE_FROM_MALMEN, MAIN_SQUARE, PSYCHIATRY_SPOT } from './hospital/grounds'
import { addMainComplex } from './hospital/mainComplex'
import { addPsychiatryBuilding } from './hospital/psychiatry'

const CENTRE: UnitPoint = [0, 0]
const ARENA_ROUTE_PREFIX: UnitPoint[] = [ENTRANCE_FROM_ARENA, [-4.2, 4], [-2.9, 2.6]]
const MALMEN_ROUTE_PREFIX: UnitPoint[] = [ENTRANCE_FROM_MALMEN, [2.9, 5], [3.3, 3]]

const WALK_ROUTES: UnitPoint[][] = [
  [...ARENA_ROUTE_PREFIX, [-2.9, 0], CENTRE],
  [...ARENA_ROUTE_PREFIX, [-2.9, 0], MAIN_SQUARE],
  [...ARENA_ROUTE_PREFIX, [-2.9, 0], [3.3, 0], PSYCHIATRY_SPOT],
  [...MALMEN_ROUTE_PREFIX, [3.3, 0], CENTRE],
  [...MALMEN_ROUTE_PREFIX, [3.3, 0], [-2.9, 0], MAIN_SQUARE],
  [...MALMEN_ROUTE_PREFIX, PSYCHIATRY_SPOT],
]

function build(parts: PocketParts) {
  addMainComplex(parts)
  addPsychiatryBuilding(parts)
  addGrounds(parts)
}

export const hospital: PocketKit = {
  build,
  flatRadius: 8.5,
  waterBodies: [],
  places: { 'Länssjukhuset': MAIN_SQUARE, Psykiatrin: PSYCHIATRY_SPOT },
  walkRoutes: WALK_ROUTES,
}
