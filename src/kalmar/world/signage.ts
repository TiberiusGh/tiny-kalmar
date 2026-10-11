import type { UnitPoint } from '../sphericalGeometry'
import { addLandmarkPlaque } from './landmarkPlaque'
import { pockets, pocketEntrances, type Pocket, type PocketId } from './layout'
import type { PocketParts } from './pocketKit'
import { headingToward } from './signLabels'
import { addSignpost } from './furnitureProps'
import { farjestadenQuayCentre, MAINLAND_QUAY_CENTRE } from './pockets/dessiBerths'

type SignTarget = PocketId | { text: string; toward: UnitPoint }

interface SignpostSpec {
  at: UnitPoint | 'besideFirstEntrance'
  targets: SignTarget[]
}

interface PlaqueSpec {
  at: UnitPoint
  facingDegrees: number
  text: string
}

const DESTINATION_NAMES: Record<PocketId, string> = {
  gamlaStan: 'Stortorget',
  ovreStaden: 'Larmtorget',
  slottet: 'Kalmar slott',
  kattrumpan: 'Kattrumpan',
  station: 'Kalmar C',
  university: 'Linnéuniv.',
  varvsholmen: 'Varvsholmen',
  manor: 'Krusenstierna',
  malmen: 'Malmen',
  arena: 'Guldfågeln',
  fredriksskans: 'Fredriksskans',
  stenso: 'Stensö',
  ango: 'Ängö',
  sjofartsmuseum: 'Sjöfartsmus.',
  badet: 'Sundsbadet',
  kalmarsund: 'Kalmarsund',
  borgholm: 'Borgholm',
  farjestaden: 'Färjestaden',
  alvaret: 'Stora Alvaret',
  eketorp: 'Eketorps borg',
  hospital: 'Länssjukhuset',
  olandsbron: 'Ölandsbron',
}

const ENTRANCE_INWARD_DISTANCE = 2.4
const ENTRANCE_SIDEWAYS_DISTANCE = 1.5

function via(id: PocketId, neighbour: PocketId, destination: PocketId): SignTarget {
  return { text: DESTINATION_NAMES[destination], toward: pocketEntrances[id]![neighbour]! }
}

const SIGNPOSTS: Partial<Record<PocketId, SignpostSpec[]>> = {
  gamlaStan: [
    { at: [3.4, -3.2], targets: [{ text: 'Larmgatan', toward: pocketEntrances.gamlaStan!.ovreStaden! }, 'slottet'] },
    { at: 'besideFirstEntrance', targets: [{ text: 'S. Långgatan', toward: pocketEntrances.gamlaStan!.kattrumpan! }, { text: 'V. Sjögatan', toward: pocketEntrances.gamlaStan!.university! }] },
  ],
  ovreStaden: [
    { at: [1.3, 4.5], targets: [{ text: 'Storgatan', toward: pocketEntrances.ovreStaden!.gamlaStan! }, 'slottet'] },
  ],
  stenso: [{ at: [1.8, -1.1], targets: ['arena', 'fredriksskans'] }],
  manor: [
    { at: [3.2, 6.8], targets: ['varvsholmen', 'olandsbron'] },
    { at: [-6.8, 2.8], targets: ['malmen', 'varvsholmen'] },
    { at: [-5.8, -5.6], targets: ['sjofartsmuseum', 'malmen'] },
    { at: [6.9, 1], targets: ['olandsbron', 'varvsholmen'] },
  ],
  station: [
    { at: [4.2, 4.7], targets: ['kattrumpan', via('station', 'kattrumpan', 'gamlaStan')] },
    { at: [-5.4, 7], targets: ['university', 'kattrumpan'] },
    { at: [0, -7.4], targets: ['ango', via('station', 'ango', 'badet')] },
  ],
  arena: [
    { at: [-5, 7.9], targets: ['slottet', via('arena', 'slottet', 'gamlaStan')] },
    { at: [8.2, 3.8], targets: ['malmen', via('arena', 'malmen', 'ovreStaden')] },
    { at: [-9.3, -2.6], targets: ['stenso', via('arena', 'stenso', 'fredriksskans')] },
    { at: [5.8, -6.9], targets: ['sjofartsmuseum', 'hospital'] },
  ],
  kattrumpan: [{ at: 'besideFirstEntrance', targets: ['gamlaStan', 'station'] }],
  slottet: [{ at: [1, 10], targets: ['gamlaStan', 'arena'] }],
  university: [{ at: 'besideFirstEntrance', targets: ['gamlaStan', 'station'] }],
  varvsholmen: [{ at: 'besideFirstEntrance', targets: ['ovreStaden', 'olandsbron'] }],
  malmen: [{ at: 'besideFirstEntrance', targets: ['ovreStaden', 'arena'] }],
  hospital: [{ at: 'besideFirstEntrance', targets: ['arena', 'malmen'] }],
  fredriksskans: [{ at: 'besideFirstEntrance', targets: ['slottet', 'stenso'] }],
  ango: [{ at: [-3.1, 2.9], targets: ['station', 'badet'] }],
  sjofartsmuseum: [{ at: 'besideFirstEntrance', targets: ['manor', 'badet'] }],
  badet: [{ at: 'besideFirstEntrance', targets: ['ango', 'sjofartsmuseum'] }],
  borgholm: [{ at: 'besideFirstEntrance', targets: ['farjestaden'] }],
  alvaret: [{ at: 'besideFirstEntrance', targets: ['farjestaden', 'eketorp'] }],
  eketorp: [{ at: 'besideFirstEntrance', targets: ['alvaret'] }],
  olandsbron: [{ at: [2.8, 5], targets: [{ text: 'Dessi-båten', toward: MAINLAND_QUAY_CENTRE }, { text: 'Färjestaden', toward: [0, -6.4] }] }],
  farjestaden: [{ at: [-2, 2.3], targets: [{ text: 'Dessi-båten', toward: farjestadenQuayCentre() }, 'borgholm', 'alvaret'] }],
}

const PLAQUES: Partial<Record<PocketId, PlaqueSpec[]>> = {
  gamlaStan: [{ at: [0.6, 6.0], facingDegrees: 270, text: 'Kalmar domkyrka' }],
  slottet: [{ at: [-8.6, 2.5], facingDegrees: 180, text: 'Kalmar slott' }],
  ovreStaden: [
    { at: [3.8, -5.2], facingDegrees: 180, text: 'Kalmar teater' },
    { at: [5.6, 3.9], facingDegrees: 105, text: 'Gamla vattentornet' },
  ],
  kattrumpan: [
    { at: [-2, 3], facingDegrees: 270, text: 'Tullhuset' },
    { at: [3.4, 5.5], facingDegrees: 270, text: 'Ångkvarnen' },
  ],
  station: [{ at: [1.8, -5.1], facingDegrees: 270, text: 'Kalmar centralstation' }],
  arena: [{ at: [1.4, 5.4], facingDegrees: 90, text: 'Guldfågeln Arena' }],
  university: [{ at: [1.6, -1.35], facingDegrees: 90, text: 'Universitetsbiblioteket' }],
  hospital: [{ at: [5.6, -0.6], facingDegrees: 90, text: 'Psykiatrin' }],
  eketorp: [
    { at: [0.5, -2.9], facingDegrees: 270, text: 'Långe Jan' },
    { at: [-1.2, 3.2], facingDegrees: 90, text: 'Eketorps borg' },
  ],
  borgholm: [{ at: [1.45, -3.9], facingDegrees: 270, text: 'Borgholms slottsruin' }],
}

function pocketIdOf(pocket: Pocket) {
  return (Object.keys(pockets) as PocketId[]).find((id) => pockets[id] === pocket)
}

function besideEntrance(id: PocketId, neighbour: PocketId): UnitPoint {
  const [east, north] = pocketEntrances[id]![neighbour]!
  const distance = Math.hypot(east, north)
  const inward: UnitPoint = [-east / distance, -north / distance]
  const sideways: UnitPoint = [-inward[1], inward[0]]
  return [east + inward[0] * ENTRANCE_INWARD_DISTANCE + sideways[0] * ENTRANCE_SIDEWAYS_DISTANCE, north + inward[1] * ENTRANCE_INWARD_DISTANCE + sideways[1] * ENTRANCE_SIDEWAYS_DISTANCE]
}

function firstNeighbour(id: PocketId) {
  return Object.keys(pocketEntrances[id]!)[0] as PocketId
}

function targetText(target: SignTarget) {
  return typeof target === 'string' ? DESTINATION_NAMES[target] : target.text
}

function targetPoint(id: PocketId, target: SignTarget) {
  return typeof target === 'string' ? pocketEntrances[id]![target]! : target.toward
}

function addSignpostSpec(parts: PocketParts, id: PocketId, spec: SignpostSpec) {
  const at = spec.at === 'besideFirstEntrance' ? besideEntrance(id, firstNeighbour(id)) : spec.at
  const headings = spec.targets.map((target) => headingToward(at, targetPoint(id, target)))
  addSignpost(parts.structure, at, 0, { labels: parts.labels, texts: spec.targets.map(targetText), headings })
}

export function addPocketSignage(pocket: Pocket, parts: PocketParts) {
  const id = pocketIdOf(pocket)
  if (!id) return
  SIGNPOSTS[id]?.forEach((spec) => addSignpostSpec(parts, id, spec))
  PLAQUES[id]?.forEach((plaque) => addLandmarkPlaque(parts.structure, plaque.at, plaque.facingDegrees, { labels: parts.labels, text: plaque.text }))
}
