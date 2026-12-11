import { addCathedral } from '../../buildings/cathedral'
import { buildingFootprints } from '../../buildings/footprints'
import { rectangleRing } from '../../buildings/orientedFrame'
import type { UnitPoint } from '../../sphericalGeometry'
import { addMeadowGrass, frameAt } from '../decor'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addCityWall, rampartRoute } from './gamlaStan/cityWall'
import { addTownHouses } from './gamlaStan/houseRows'
import { addSquareProps } from './gamlaStan/squareProps'
import { ENTRANCE_APPROACHES, addStreets } from './gamlaStan/streets'
import { addTownHall } from './gamlaStan/townHall'

const PLACES: Record<string, UnitPoint> = {
  Stortorget: [0, 0],
  'Kalmar domkyrka': [0, 4],
  'Lilla Torget': [7, -5.5],
  Jordbroporten: [-6.4, -4.7],
}

const TAILS_FROM_CENTRE: UnitPoint[][] = [
  [[0, 4]],
  [
    [-2, -1.6],
    [-4.4, -3.2],
    [-6.4, -4.7],
  ],
  [
    [0.8, -2.2],
    [2.5, -4.4],
    [4.4, -5.4],
    [7, -5.5],
  ],
]

function addCathedralOnSquare(parts: PocketParts) {
  const bodyFrame = frameAt([0, 8.6], 3, 2.2)
  addCathedral(parts.structure, parts.details, bodyFrame)
  parts.footprints.push(...buildingFootprints(rectangleRing(bodyFrame)))
}

function walkRoutes(): UnitPoint[][] {
  const approachRoutes = Object.values(ENTRANCE_APPROACHES).flatMap((approach) => {
    const toCentre = approach.map((point): UnitPoint => [point[0], point[1]])
    return [toCentre, ...TAILS_FROM_CENTRE.map((tail) => [...toCentre, ...tail])]
  })
  return [...approachRoutes, rampartRoute()]
}

function build(parts: PocketParts) {
  addStreets(parts)
  addCathedralOnSquare(parts)
  addTownHall(parts)
  addTownHouses(parts)
  addCityWall(parts)
  addSquareProps(parts)
  addMeadowGrass(parts, frameAt([0, -11.2], 5, 0.8), 30, 7201)
}

export const gamlaStan: PocketKit = {
  build,
  flatRadius: 13,
  waterBodies: [],
  places: PLACES,
  walkRoutes: walkRoutes(),
}
