import { addCathedral } from '../../buildings/cathedral'
import { buildingFootprints } from '../../buildings/footprints'
import { rectangleRing } from '../../buildings/orientedFrame'
import { addMeadowGrass, frameAt } from '../decor'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addCityWall } from './gamlaStan/cityWall'
import { addTownHouses } from './gamlaStan/houseRows'
import { addSquareProps } from './gamlaStan/squareProps'
import { addStreets } from './gamlaStan/streets'
import { addTownHall } from './gamlaStan/townHall'

function addCathedralOnSquare(parts: PocketParts) {
  const bodyFrame = frameAt([0, 8.3], 2.5, 2)
  addCathedral(parts.structure, parts.details, bodyFrame)
  parts.footprints.push(...buildingFootprints(rectangleRing(bodyFrame)))
}

function build(parts: PocketParts) {
  addStreets(parts)
  addCathedralOnSquare(parts)
  addTownHall(parts)
  addTownHouses(parts)
  addCityWall(parts)
  addSquareProps(parts)
  addMeadowGrass(parts, frameAt([0, -10.5], 8, 1.2), 40, 7201)
}

export const gamlaStan: PocketKit = {
  build,
  flatRadius: 13,
  waterBodies: [],
  places: { Stortorget: [0, 0], 'Kalmar domkyrka': [0, 4], 'Lilla Torget': [6, -3], Jordbroporten: [-6, -5.6] },
}
