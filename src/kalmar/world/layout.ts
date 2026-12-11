import type { UnitPoint } from '../sphericalGeometry'
import { globeDirection, rotationFacing, type GlobePlacement, type GlobePoint } from './globe'
import type { PocketKit } from './pocketKit'
import { arena } from './pockets/arena'
import { beach } from './pockets/beach'
import { gamlaStan } from './pockets/gamlaStan'
import { hospital } from './pockets/hospital'
import { varvsholmen } from './pockets/varvsholmen'
import { malmen } from './pockets/malmen'
import { stenso } from './pockets/stenso'
import { ango } from './pockets/ango'
import { sjofartsmuseum } from './pockets/sjofartsmuseum'
import { borgholm } from './pockets/borgholm'
import { farjestaden } from './pockets/farjestaden'
import { alvaret } from './pockets/alvaret'
import { eketorp } from './pockets/eketorp'
import { kalmarsund } from './pockets/kalmarsund'
import { kattrumpan } from './pockets/kattrumpan'
import { manor } from './pockets/manor'
import { olandsBridge } from './pockets/olandsBridge'
import { ovreStaden } from './pockets/ovreStaden'
import { slottet } from './pockets/slottet'
import { station } from './pockets/station'
import { university } from './pockets/university'

export interface Pocket extends GlobePlacement {
  kit: PocketKit
}

export type PocketId = keyof typeof pockets

export type PathWaypoint = GlobePoint | { pocket: PocketId; point: UnitPoint } | { pocket: PocketId; entranceTowards: PocketId } | { joinNearestPath: true }

export interface WorldPath {
  halfWidth: number
  waypoints: PathWaypoint[]
}

const ISLAND_LONGITUDE = 180
const BRIDGE_POINT: GlobePoint = { latitude: -3.5, longitude: 157.2 }
const FARJESTADEN_POINT: GlobePoint = { latitude: -4.7, longitude: ISLAND_LONGITUDE }
const BADET_POINT: GlobePoint = { latitude: -73.7, longitude: 309.6 }
const EKETORP_POINT: GlobePoint = { latitude: -66.1, longitude: ISLAND_LONGITUDE }

export const pockets = {
  gamlaStan: { kit: gamlaStan, latitude: 58.4, longitude: 268.7, rotationDegrees: 90 },
  ovreStaden: { kit: ovreStaden, latitude: 63.5, longitude: 105, rotationDegrees: -21 },
  slottet: { kit: slottet, latitude: 36.4, longitude: 9.7, rotationDegrees: 34 },
  kattrumpan: { kit: kattrumpan, latitude: 6.9, longitude: 308.9, rotationDegrees: 18 },
  station: { kit: station, latitude: -34.4, longitude: 273.4, rotationDegrees: 21 },
  university: { kit: university, latitude: 5.1, longitude: 240.4, rotationDegrees: -9 },
  varvsholmen: { kit: varvsholmen, latitude: 15.7, longitude: 125.6, rotationDegrees: -16 },
  manor: { kit: manor, latitude: -22.2, longitude: 114, rotationDegrees: -13 },
  malmen: { kit: malmen, latitude: 21.7, longitude: 89.6, rotationDegrees: -12 },
  arena: { kit: arena, latitude: -7.2, longitude: 53.9, rotationDegrees: -5 },
  stenso: { kit: stenso, latitude: -12.2, longitude: 1.4, rotationDegrees: 5 },
  ango: { kit: ango, latitude: -36, longitude: 328.4, rotationDegrees: 39 },
  sjofartsmuseum: { kit: sjofartsmuseum, latitude: -48.7, longitude: 79.1, rotationDegrees: 8 },
  badet: { kit: beach, ...BADET_POINT, rotationDegrees: rotationFacing(BADET_POINT, globeDirection(EKETORP_POINT)) },
  kalmarsund: { kit: kalmarsund, latitude: -20, longitude: ISLAND_LONGITUDE, rotationDegrees: 0 },
  borgholm: { kit: borgholm, latitude: 26.1, longitude: ISLAND_LONGITUDE, rotationDegrees: 0 },
  farjestaden: { kit: farjestaden, ...FARJESTADEN_POINT, rotationDegrees: 0 },
  alvaret: { kit: alvaret, latitude: -35.8, longitude: ISLAND_LONGITUDE, rotationDegrees: 0 },
  eketorp: { kit: eketorp, ...EKETORP_POINT, rotationDegrees: 0 },
  hospital: { kit: hospital, latitude: -48.1, longitude: 21.9, rotationDegrees: -92 },
  olandsbron: { kit: olandsBridge, ...BRIDGE_POINT, rotationDegrees: rotationFacing(BRIDGE_POINT, globeDirection(FARJESTADEN_POINT)) + 90 },
} satisfies Record<string, Pocket>

export const pocketEntrances: Partial<Record<PocketId, Partial<Record<PocketId, UnitPoint>>>> = {
  gamlaStan: { ovreStaden: [10.93, -1.63], slottet: [2.97, -10.64], kattrumpan: [-8.75, -6.74], university: [-10.1, 4.48] },
  ovreStaden: { gamlaStan: [0, 8.5], slottet: [-8.31, 1.79], varvsholmen: [8.35, -1.58], malmen: [-1.12, -8.43] },
  slottet: { gamlaStan: [0, 11.05], ovreStaden: [10.07, 4.55], kattrumpan: [-10.32, 3.96], arena: [3.42, -10.51] },
  kattrumpan: { gamlaStan: [0, 9.35], slottet: [9.03, 2.43], station: [-6.66, -6.56], university: [-8.82, 3.11] },
  university: { gamlaStan: [0, 8.5], kattrumpan: [8.2, 2.24], station: [4.9, -6.95] },
  varvsholmen: { ovreStaden: [-4.74, 2.83], manor: [-1.17, -5.4], olandsbron: [4.71, -2.89] },
  malmen: { ovreStaden: [0.66, 5.91], manor: [5.52, -2.22], arena: [-5.05, -3.15] },
  hospital: { arena: [-5.19, 5.03], sjofartsmuseum: [2.46, 6.79] },
  arena: { slottet: [-2.93, 8.88], malmen: [8.93, 2.77], stenso: [-8.08, -4.7], hospital: [3, -8.9] },
  station: { kattrumpan: [5.29, 6.65], university: [-4.18, 7.4], ango: [2.35, -8.17] },
  ango: { station: [-2.78, 5.74], stenso: [6.37, -0.33], badet: [1.49, -6.2] },
  manor: { varvsholmen: [1.65, 7.47], malmen: [-7.51, 1.46], sjofartsmuseum: [-4.44, -6.23], olandsbron: [7.35, 2.14] },
  sjofartsmuseum: { manor: [4.22, 2.87], hospital: [-5.03, 0.83], badet: [-1.04, -4.99] },
  stenso: { arena: [5.52, -0.09], ango: [-4.53, -3.16] },
  badet: { ango: [-5.95, 0.65], sjofartsmuseum: [-0.68, 5.91] },
  borgholm: { farjestaden: [0, -4.67] },
  farjestaden: { borgholm: [0, 5.1], alvaret: [0, -5.1], olandsbron: [-5.1, 0.17] },
  alvaret: { farjestaden: [0, 4.67], eketorp: [0, -4.67] },
  eketorp: { alvaret: [0, 4.25] },
}

const LINKS: [PocketId, PocketId][] = [
  ['gamlaStan', 'ovreStaden'],
  ['gamlaStan', 'slottet'],
  ['gamlaStan', 'kattrumpan'],
  ['gamlaStan', 'university'],
  ['ovreStaden', 'slottet'],
  ['ovreStaden', 'varvsholmen'],
  ['ovreStaden', 'malmen'],
  ['slottet', 'kattrumpan'],
  ['slottet', 'arena'],
  ['kattrumpan', 'station'],
  ['kattrumpan', 'university'],
  ['station', 'university'],
  ['station', 'ango'],
  ['varvsholmen', 'manor'],
  ['manor', 'malmen'],
  ['manor', 'sjofartsmuseum'],
  ['malmen', 'arena'],
  ['arena', 'stenso'],
  ['stenso', 'ango'],
  ['ango', 'badet'],
  ['sjofartsmuseum', 'badet'],
  ['borgholm', 'farjestaden'],
  ['farjestaden', 'alvaret'],
  ['alvaret', 'eketorp'],
  ['hospital', 'arena'],
  ['hospital', 'sjofartsmuseum'],
]

const BRIDGE_DECK_END = 6.4

export const worldPaths: WorldPath[] = [
  ...LINKS.map(([from, to]): WorldPath => ({
    halfWidth: 0.8,
    waypoints: [
      { pocket: from, entranceTowards: to },
      { pocket: to, entranceTowards: from },
    ],
  })),
  {
    halfWidth: 0.8,
    waypoints: [
      { pocket: 'olandsbron', point: [0, -BRIDGE_DECK_END] },
      { pocket: 'farjestaden', entranceTowards: 'olandsbron' },
    ],
  },
  {
    halfWidth: 0.8,
    waypoints: [
      { pocket: 'olandsbron', point: [0, BRIDGE_DECK_END] },
      { pocket: 'varvsholmen', entranceTowards: 'olandsbron' },
    ],
  },
  {
    halfWidth: 0.8,
    waypoints: [
      { pocket: 'olandsbron', point: [0, BRIDGE_DECK_END] },
      { pocket: 'manor', entranceTowards: 'olandsbron' },
    ],
  },
]
