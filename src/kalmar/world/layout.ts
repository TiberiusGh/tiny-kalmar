import type { UnitPoint } from '../sphericalGeometry'
import { globeDirection, rotationFacing, type GlobePlacement, type GlobePoint } from './globe'
import type { PocketKit } from './pocketKit'
import { arena } from './pockets/arena'
import { beach } from './pockets/beach'
import { gamlaStan } from './pockets/gamlaStan'
import { hospital } from './pockets/hospital'
import { varvsholmen } from './pockets/varvsholmen'
import { malmen } from './pockets/malmen'
import { fredriksskans } from './pockets/fredriksskans'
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
const BRIDGE_POINT: GlobePoint = { latitude: -4.2, longitude: 158 }
const FARJESTADEN_POINT: GlobePoint = { latitude: -5.3, longitude: ISLAND_LONGITUDE }
const BADET_POINT: GlobePoint = { latitude: -77.9, longitude: 315.1 }
const EKETORP_POINT: GlobePoint = { latitude: -64.4, longitude: ISLAND_LONGITUDE }

export const pockets = {
  gamlaStan: { kit: gamlaStan, latitude: 90, longitude: 0, rotationDegrees: -15 },
  ovreStaden: { kit: ovreStaden, latitude: 33.9, longitude: 64.6, rotationDegrees: 15 },
  slottet: { kit: slottet, latitude: 26.9, longitude: 346.9, rotationDegrees: 23 },
  kattrumpan: { kit: kattrumpan, latitude: 2.3, longitude: 291.4, rotationDegrees: -3 },
  station: { kit: station, latitude: -16.6, longitude: 242.8, rotationDegrees: -15 },
  university: { kit: university, latitude: 32.3, longitude: 246.9, rotationDegrees: -28 },
  varvsholmen: { kit: varvsholmen, latitude: 40.2, longitude: 122.3, rotationDegrees: 4 },
  manor: { kit: manor, latitude: 1.7, longitude: 119.1, rotationDegrees: 10 },
  malmen: { kit: malmen, latitude: -9.2, longitude: 79.6, rotationDegrees: 12 },
  arena: { kit: arena, latitude: -10.1, longitude: 33.5, rotationDegrees: 13 },
  fredriksskans: { kit: fredriksskans, latitude: -22.2, longitude: 331.6, rotationDegrees: 30 },
  stenso: { kit: stenso, latitude: -47.3, longitude: 3.1, rotationDegrees: 30 },
  ango: { kit: ango, latitude: -44, longitude: 282.6, rotationDegrees: 1 },
  sjofartsmuseum: { kit: sjofartsmuseum, latitude: -35.2, longitude: 112.3, rotationDegrees: 21 },
  badet: { kit: beach, ...BADET_POINT, rotationDegrees: rotationFacing(BADET_POINT, globeDirection(EKETORP_POINT)) },
  kalmarsund: { kit: kalmarsund, latitude: -20, longitude: ISLAND_LONGITUDE, rotationDegrees: 0 },
  borgholm: { kit: borgholm, latitude: 23.5, longitude: ISLAND_LONGITUDE, rotationDegrees: 0 },
  farjestaden: { kit: farjestaden, ...FARJESTADEN_POINT, rotationDegrees: 0 },
  alvaret: { kit: alvaret, latitude: -34.9, longitude: ISLAND_LONGITUDE, rotationDegrees: 0 },
  eketorp: { kit: eketorp, ...EKETORP_POINT, rotationDegrees: 0 },
  hospital: { kit: hospital, latitude: -49.6, longitude: 66.3, rotationDegrees: 0 },
  olandsbron: { kit: olandsBridge, ...BRIDGE_POINT, rotationDegrees: rotationFacing(BRIDGE_POINT, globeDirection(FARJESTADEN_POINT)) + 90 },
} satisfies Record<string, Pocket>

export const pocketEntrances: Partial<Record<PocketId, Partial<Record<PocketId, UnitPoint>>>> = {
  gamlaStan: { ovreStaden: [10.93, -1.63], slottet: [2.97, -10.64], kattrumpan: [-8.75, -6.74], university: [-10.1, 4.48] },
  ovreStaden: { gamlaStan: [0, 8.5], slottet: [-8.31, 1.79], varvsholmen: [8.35, -1.58], malmen: [-1.12, -8.43] },
  slottet: { gamlaStan: [0, 11.05], ovreStaden: [10.07, 4.55], kattrumpan: [-10.32, 3.96], arena: [3.42, -10.51], fredriksskans: [-9.1, -6.27] },
  kattrumpan: { gamlaStan: [0, 9.35], slottet: [9.03, 2.43], station: [-6.66, -6.56], university: [-8.82, 3.11], fredriksskans: [6.24, -6.96] },
  university: { gamlaStan: [0, 8.5], kattrumpan: [8.2, 2.24], station: [4.9, -6.95] },
  varvsholmen: { ovreStaden: [-4.74, 2.83], manor: [-1.17, -5.4], olandsbron: [4.71, -2.89] },
  malmen: { ovreStaden: [0.66, 5.91], manor: [5.52, -2.22], arena: [-5.05, -3.15], hospital: [-4.6, -4.4] },
  hospital: { arena: [-5.19, 5.03], malmen: [2.46, 6.79] },
  arena: { slottet: [-2.93, 8.88], malmen: [8.93, 2.77], stenso: [-8.08, -4.7], sjofartsmuseum: [6.89, -6.32], hospital: [3, -8.9] },
  fredriksskans: { slottet: [4.38, 4.03], kattrumpan: [-3.44, 4.86], stenso: [0.68, -5.91] },
  station: { kattrumpan: [5.29, 6.65], university: [-4.18, 7.4], ango: [2.35, -8.17] },
  ango: { station: [-2.78, 5.74], stenso: [6.37, -0.33], badet: [1.49, -6.2] },
  manor: { varvsholmen: [1.65, 7.47], malmen: [-7.51, 1.46], sjofartsmuseum: [-4.44, -6.23], olandsbron: [7.35, 2.14] },
  sjofartsmuseum: { manor: [4.22, 2.87], arena: [-5.03, 0.83], badet: [-1.04, -4.99] },
  stenso: { arena: [5.52, -0.09], fredriksskans: [-0.83, 5.46], ango: [-4.53, -3.16] },
  badet: { ango: [-0.11, -5.95], sjofartsmuseum: [-0.68, 5.91] },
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
  ['slottet', 'fredriksskans'],
  ['kattrumpan', 'station'],
  ['kattrumpan', 'university'],
  ['kattrumpan', 'fredriksskans'],
  ['station', 'university'],
  ['station', 'ango'],
  ['varvsholmen', 'manor'],
  ['manor', 'malmen'],
  ['manor', 'sjofartsmuseum'],
  ['malmen', 'arena'],
  ['arena', 'stenso'],
  ['arena', 'sjofartsmuseum'],
  ['fredriksskans', 'stenso'],
  ['stenso', 'ango'],
  ['ango', 'badet'],
  ['sjofartsmuseum', 'badet'],
  ['borgholm', 'farjestaden'],
  ['farjestaden', 'alvaret'],
  ['alvaret', 'eketorp'],
  ['hospital', 'arena'],
  ['hospital', 'malmen'],
]

const BRIDGE_DECK_END = 6.4

export const worldPaths: WorldPath[] = [
  ...LINKS.map(([from, to]): WorldPath => ({ halfWidth: 0.8, waypoints: [{ pocket: from, entranceTowards: to }, { pocket: to, entranceTowards: from }] })),
  { halfWidth: 0.8, waypoints: [{ pocket: 'olandsbron', point: [0, -BRIDGE_DECK_END] }, { pocket: 'farjestaden', entranceTowards: 'olandsbron' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'olandsbron', point: [0, BRIDGE_DECK_END] }, { pocket: 'varvsholmen', entranceTowards: 'olandsbron' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'olandsbron', point: [0, BRIDGE_DECK_END] }, { pocket: 'manor', entranceTowards: 'olandsbron' }] },
]
