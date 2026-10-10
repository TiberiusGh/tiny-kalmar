import type { UnitPoint } from '../sphericalGeometry'
import type { GlobePlacement, GlobePoint } from './globe'
import type { PocketKit } from './pocketKit'
import { arena } from './pockets/arena'
import { beach } from './pockets/beach'
import { gamlaStan } from './pockets/gamlaStan'
import { kattrumpan } from './pockets/kattrumpan'
import { oland } from './pockets/oland'
import { ovreStaden } from './pockets/ovreStaden'
import { slottet } from './pockets/slottet'
import { allotments, kiosk, midsummer, picnic, playground, windmill } from './pockets/vignettes'
import { olandsBridge } from './pockets/olandsBridge'
import { lighthouse } from './pockets/lighthouse'
import { manor } from './pockets/manor'
import { station } from './pockets/station'
import { university } from './pockets/university'

export interface Pocket extends GlobePlacement {
  kit: PocketKit
}

export type PocketId = keyof typeof pockets

export type PathWaypoint = GlobePoint | { pocket: PocketId; point: UnitPoint } | { pocket: PocketId; edgeTowards: PocketId }

export interface WorldPath {
  halfWidth: number
  waypoints: PathWaypoint[]
}

export const pockets = {
  gamlaStan: { kit: gamlaStan, latitude: 90, longitude: 0, rotationDegrees: 0 },
  ovreStaden: { kit: ovreStaden, latitude: 48, longitude: 210, rotationDegrees: 0 },
  slottet: { kit: slottet, latitude: 40, longitude: 280, rotationDegrees: 0 },
  kattrumpan: { kit: kattrumpan, latitude: 45, longitude: 110, rotationDegrees: 0 },
  station: { kit: station, latitude: 0, longitude: 35, rotationDegrees: 0 },
  university: { kit: university, latitude: -5, longitude: 145, rotationDegrees: 0 },
  manor: { kit: manor, latitude: -8, longitude: 225, rotationDegrees: 0 },
  arena: { kit: arena, latitude: -5, longitude: 310, rotationDegrees: 90 },
  beach: { kit: beach, latitude: -50, longitude: 95, rotationDegrees: -90 },
  lighthouse: { kit: lighthouse, latitude: -52, longitude: 20, rotationDegrees: 0 },
  olandsbron: { kit: olandsBridge, latitude: -64.8, longitude: 180, rotationDegrees: 0 },
  oland: { kit: oland, latitude: -90, longitude: 0, rotationDegrees: 0 },
  allotments: { kit: allotments, latitude: 30, longitude: 55, rotationDegrees: 0 },
  midsummer: { kit: midsummer, latitude: 25, longitude: 345, rotationDegrees: 0 },
  kiosk: { kit: kiosk, latitude: 12, longitude: 250, rotationDegrees: 0 },
  windmill: { kit: windmill, latitude: -32, longitude: 140, rotationDegrees: 0 },
  playground: { kit: playground, latitude: -35, longitude: 265, rotationDegrees: 0 },
  picnic: { kit: picnic, latitude: -30, longitude: 335, rotationDegrees: 0 },
} satisfies Record<string, Pocket>

export const worldPaths: WorldPath[] = [
  { halfWidth: 0.9, waypoints: [{ pocket: 'gamlaStan', edgeTowards: 'kattrumpan' }, { pocket: 'kattrumpan', edgeTowards: 'gamlaStan' }] },
  { halfWidth: 0.9, waypoints: [{ pocket: 'gamlaStan', edgeTowards: 'ovreStaden' }, { pocket: 'ovreStaden', edgeTowards: 'gamlaStan' }] },
  { halfWidth: 0.9, waypoints: [{ pocket: 'gamlaStan', edgeTowards: 'slottet' }, { pocket: 'slottet', edgeTowards: 'gamlaStan' }] },
  { halfWidth: 0.9, waypoints: [{ pocket: 'gamlaStan', edgeTowards: 'station' }, { pocket: 'station', edgeTowards: 'gamlaStan' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'ovreStaden', edgeTowards: 'slottet' }, { pocket: 'slottet', edgeTowards: 'ovreStaden' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'station', edgeTowards: 'university' }, { latitude: 8, longitude: 90 }, { pocket: 'university', edgeTowards: 'station' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'university', edgeTowards: 'manor' }, { pocket: 'manor', edgeTowards: 'university' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'manor', edgeTowards: 'arena' }, { latitude: -12, longitude: 268 }, { pocket: 'arena', edgeTowards: 'manor' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'arena', edgeTowards: 'station' }, { pocket: 'station', edgeTowards: 'arena' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'kattrumpan', edgeTowards: 'university' }, { pocket: 'university', edgeTowards: 'kattrumpan' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'ovreStaden', edgeTowards: 'manor' }, { pocket: 'manor', edgeTowards: 'ovreStaden' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'slottet', edgeTowards: 'arena' }, { pocket: 'arena', edgeTowards: 'slottet' }] },
  { halfWidth: 0.7, waypoints: [{ pocket: 'station', edgeTowards: 'lighthouse' }, { pocket: 'lighthouse', edgeTowards: 'station' }] },
  { halfWidth: 0.7, waypoints: [{ pocket: 'university', edgeTowards: 'beach' }, { pocket: 'beach', edgeTowards: 'university' }] },
  { halfWidth: 0.7, waypoints: [{ pocket: 'beach', edgeTowards: 'lighthouse' }, { latitude: -48, longitude: 55 }, { pocket: 'lighthouse', edgeTowards: 'beach' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'manor', edgeTowards: 'olandsbron' }, { latitude: -35, longitude: 200 }, { pocket: 'olandsbron', point: [0, 6] }] },
]
