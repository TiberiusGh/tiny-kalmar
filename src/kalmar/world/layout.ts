import type { UnitPoint } from '../sphericalGeometry'
import { globeDirection, rotationFacing, type GlobePlacement, type GlobePoint } from './globe'
import type { PocketKit } from './pocketKit'
import { arena } from './pockets/arena'
import { beach } from './pockets/beach'
import { gamlaStan } from './pockets/gamlaStan'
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
const BRIDGE_POINT: GlobePoint = { latitude: -4.5, longitude: 158.4 }
const FARJESTADEN_POINT: GlobePoint = { latitude: -5.6, longitude: ISLAND_LONGITUDE }
const BADET_POINT: GlobePoint = { latitude: -80.5, longitude: 38.3 }
const EKETORP_POINT: GlobePoint = { latitude: -63.5, longitude: ISLAND_LONGITUDE }

export const pockets = {
  gamlaStan: { kit: gamlaStan, latitude: 90, longitude: 0, rotationDegrees: 0 },
  ovreStaden: { kit: ovreStaden, latitude: 33.9, longitude: 81.5, rotationDegrees: 0 },
  slottet: { kit: slottet, latitude: 27.1, longitude: 15.6, rotationDegrees: 0 },
  kattrumpan: { kit: kattrumpan, latitude: 30.6, longitude: 307.6, rotationDegrees: 0 },
  station: { kit: station, latitude: -9.9, longitude: 272.5, rotationDegrees: 0 },
  university: { kit: university, latitude: 32.7, longitude: 246.1, rotationDegrees: 0 },
  varvsholmen: { kit: varvsholmen, latitude: 18.2, longitude: 125.2, rotationDegrees: 0 },
  manor: { kit: manor, latitude: -20.9, longitude: 116.8, rotationDegrees: 0 },
  malmen: { kit: malmen, latitude: -8.8, longitude: 76.3, rotationDegrees: 0 },
  arena: { kit: arena, latitude: -28.6, longitude: 33, rotationDegrees: 0 },
  fredriksskans: { kit: fredriksskans, latitude: -5.6, longitude: 336.1, rotationDegrees: 0 },
  stenso: { kit: stenso, latitude: -40.6, longitude: 341.1, rotationDegrees: 0 },
  ango: { kit: ango, latitude: -51.4, longitude: 290.4, rotationDegrees: 0 },
  sjofartsmuseum: { kit: sjofartsmuseum, latitude: -49, longitude: 83.1, rotationDegrees: 0 },
  badet: { kit: beach, ...BADET_POINT, rotationDegrees: rotationFacing(BADET_POINT, globeDirection(EKETORP_POINT)) },
  kalmarsund: { kit: kalmarsund, latitude: -20, longitude: ISLAND_LONGITUDE, rotationDegrees: 0 },
  borgholm: { kit: borgholm, latitude: 23.5, longitude: ISLAND_LONGITUDE, rotationDegrees: 0 },
  farjestaden: { kit: farjestaden, ...FARJESTADEN_POINT, rotationDegrees: 0 },
  alvaret: { kit: alvaret, latitude: -34.9, longitude: ISLAND_LONGITUDE, rotationDegrees: 0 },
  eketorp: { kit: eketorp, ...EKETORP_POINT, rotationDegrees: 0 },
  olandsbron: { kit: olandsBridge, ...BRIDGE_POINT, rotationDegrees: rotationFacing(BRIDGE_POINT, globeDirection(FARJESTADEN_POINT)) + 90 },
} satisfies Record<string, Pocket>

export const pocketEntrances: Partial<Record<PocketId, Partial<Record<PocketId, UnitPoint>>>> = {}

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
]

const BRIDGE_DECK_END = 6.4

export const worldPaths: WorldPath[] = [
  ...LINKS.map(([from, to]): WorldPath => ({ halfWidth: 0.8, waypoints: [{ pocket: from, entranceTowards: to }, { pocket: to, entranceTowards: from }] })),
  { halfWidth: 0.8, waypoints: [{ pocket: 'olandsbron', point: [0, -BRIDGE_DECK_END] }, { pocket: 'farjestaden', entranceTowards: 'olandsbron' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'olandsbron', point: [0, BRIDGE_DECK_END] }, { pocket: 'varvsholmen', entranceTowards: 'olandsbron' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'olandsbron', point: [0, BRIDGE_DECK_END] }, { pocket: 'manor', entranceTowards: 'olandsbron' }] },
]
