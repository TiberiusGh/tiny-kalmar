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

export type PathWaypoint = GlobePoint | { pocket: PocketId; point: UnitPoint } | { pocket: PocketId; entranceTowards: PocketId } | { joinNearestPath: true }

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
  windmill: { kit: windmill, latitude: -24, longitude: 82, rotationDegrees: 0 },
  playground: { kit: playground, latitude: -35, longitude: 265, rotationDegrees: 0 },
  picnic: { kit: picnic, latitude: -30, longitude: 335, rotationDegrees: 0 },
} satisfies Record<string, Pocket>

export const pocketEntrances: Partial<Record<PocketId, Partial<Record<PocketId, UnitPoint>>>> = {
  gamlaStan: { kattrumpan: [8.8, 3.2], ovreStaden: [-4.7, 8.1], slottet: [-9.2, -1.6], station: [5.4, -7.7] },
  kattrumpan: { gamlaStan: [0, 7.6], university: [5.1, -5.7] },
  ovreStaden: { gamlaStan: [0, 7.6], slottet: [7.3, 2.4], manor: [2.3, -7.3] },
  slottet: { gamlaStan: [0, 10.2], ovreStaden: [-8.5, 5.7], arena: [6.4, -8] },
  station: { gamlaStan: [0, 10.2], university: [10.2, -0.9], arena: [-10.2, -0.9], lighthouse: [-2, -10] },
  university: { station: [-10.2, -0.3], manor: [10.1, -1.3], kattrumpan: [-4.8, 9], beach: [-5.7, -8.4] },
  manor: { university: [-10.2, -0.6], arena: [10.2, -0.8], ovreStaden: [-2.1, 10], olandsbron: [-3.4, -9.6] },
  arena: { manor: [-1.3, 10.1], station: [0.1, -10.2], slottet: [8.9, 4.9] },
  lighthouse: { station: [3.3, 9.7], beach: [8.9, -4.9] },
  beach: { university: [-5, 8.9], lighthouse: [5.5, -8.6] },
}

export const worldPaths: WorldPath[] = [
  { halfWidth: 0.9, waypoints: [{ pocket: 'gamlaStan', entranceTowards: 'kattrumpan' }, { pocket: 'kattrumpan', entranceTowards: 'gamlaStan' }] },
  { halfWidth: 0.9, waypoints: [{ pocket: 'gamlaStan', entranceTowards: 'ovreStaden' }, { pocket: 'ovreStaden', entranceTowards: 'gamlaStan' }] },
  { halfWidth: 0.9, waypoints: [{ pocket: 'gamlaStan', entranceTowards: 'slottet' }, { pocket: 'slottet', entranceTowards: 'gamlaStan' }] },
  { halfWidth: 0.9, waypoints: [{ pocket: 'gamlaStan', entranceTowards: 'station' }, { pocket: 'station', entranceTowards: 'gamlaStan' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'ovreStaden', entranceTowards: 'slottet' }, { pocket: 'slottet', entranceTowards: 'ovreStaden' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'station', entranceTowards: 'university' }, { latitude: 8, longitude: 90 }, { pocket: 'university', entranceTowards: 'station' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'university', entranceTowards: 'manor' }, { pocket: 'manor', entranceTowards: 'university' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'manor', entranceTowards: 'arena' }, { latitude: -12, longitude: 268 }, { pocket: 'arena', entranceTowards: 'manor' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'arena', entranceTowards: 'station' }, { pocket: 'station', entranceTowards: 'arena' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'kattrumpan', entranceTowards: 'university' }, { pocket: 'university', entranceTowards: 'kattrumpan' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'ovreStaden', entranceTowards: 'manor' }, { pocket: 'manor', entranceTowards: 'ovreStaden' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'slottet', entranceTowards: 'arena' }, { pocket: 'arena', entranceTowards: 'slottet' }] },
  { halfWidth: 0.7, waypoints: [{ pocket: 'station', entranceTowards: 'lighthouse' }, { pocket: 'lighthouse', entranceTowards: 'station' }] },
  { halfWidth: 0.7, waypoints: [{ pocket: 'university', entranceTowards: 'beach' }, { pocket: 'beach', entranceTowards: 'university' }] },
  { halfWidth: 0.7, waypoints: [{ pocket: 'beach', entranceTowards: 'lighthouse' }, { latitude: -48, longitude: 55 }, { pocket: 'lighthouse', entranceTowards: 'beach' }] },
  { halfWidth: 0.8, waypoints: [{ pocket: 'manor', entranceTowards: 'olandsbron' }, { latitude: -35, longitude: 200 }, { pocket: 'olandsbron', point: [0, 6] }] },
  { halfWidth: 0.6, waypoints: [{ pocket: 'allotments', point: [0, -4.4] }, { joinNearestPath: true }] },
  { halfWidth: 0.6, waypoints: [{ pocket: 'allotments', point: [-4.2, 0] }, { joinNearestPath: true }] },
  { halfWidth: 0.6, waypoints: [{ pocket: 'midsummer', point: [0, -4.5] }, { joinNearestPath: true }] },
  { halfWidth: 0.6, waypoints: [{ pocket: 'midsummer', point: [-4.5, 0] }, { joinNearestPath: true }] },
  { halfWidth: 0.6, waypoints: [{ pocket: 'kiosk', point: [0, -4.4] }, { joinNearestPath: true }] },
  { halfWidth: 0.6, waypoints: [{ pocket: 'kiosk', point: [4.4, 0] }, { joinNearestPath: true }] },
  { halfWidth: 0.6, waypoints: [{ pocket: 'windmill', point: [-1, -4.5] }, { joinNearestPath: true }] },
  { halfWidth: 0.6, waypoints: [{ pocket: 'windmill', point: [-4.5, 0] }, { joinNearestPath: true }] },
  { halfWidth: 0.6, waypoints: [{ pocket: 'playground', point: [0, -4.6] }, { joinNearestPath: true }] },
  { halfWidth: 0.6, waypoints: [{ pocket: 'playground', point: [4.6, 0] }, { joinNearestPath: true }] },
  { halfWidth: 0.6, waypoints: [{ pocket: 'picnic', point: [0, -4.8] }, { joinNearestPath: true }] },
  { halfWidth: 0.6, waypoints: [{ pocket: 'picnic', point: [-4.8, -1] }, { joinNearestPath: true }] },
]
