import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { addArchedWindow } from '../../../buildings/archedWindow'
import { circleRing } from '../../../buildings/orientedFrame'
import { lathe, prism, type LatheStep } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

export const LANGE_JAN_BASE: UnitPoint = [0, -3.8]
const SEGMENTS = 16
const BASE_RADIUS = 0.48
const TOP_RADIUS = 0.3
const PLINTH_HEIGHT = 0.18
const FOOT_TOP = 0.75
const FOOT_RADIUS = 0.55
const TOWER_HEIGHT = 4.3
const BAND_BOTTOM = 2.55
const BAND_TOP = 3.2
const GALLERY_RADIUS = 0.5
const GALLERY_DECK = TOWER_HEIGHT + 0.08
const RAILING_HEIGHT = 0.2
const RAILING_POST_COUNT = 14
const LANTERN_RADIUS = 0.22
const LANTERN_BOTTOM = GALLERY_DECK + 0.08
const LANTERN_TOP = LANTERN_BOTTOM + 0.42
const LANTERN_SEGMENTS = 8
const WINDOW_HEIGHTS = [1.2, 1.95, 2.85, 3.6]
const SOUTH: UnitPoint = [0, -1]
const NORTH: UnitPoint = [0, 1]

const COLORS = {
  white: new Color('#f4f1e8'),
  band: new Color('#1f1f1f'),
  foot: new Color('#e6e1d4'),
  plinth: new Color('#9a9486'),
  railing: new Color('#2f3539'),
  glass: new Color('#d7ecef'),
  lanternFrame: new Color('#2f3539'),
  dome: new Color('#c8331f'),
  door: new Color('#3b2a22'),
  window: new Color('#2f3a42'),
  trim: new Color('#d9d3c4'),
}

function towerRadiusAt(height: number) {
  return BASE_RADIUS + ((TOP_RADIUS - BASE_RADIUS) * height) / TOWER_HEIGHT
}

function addTowerSection(parts: PocketParts, bottom: number, top: number, color: Color) {
  const profile = [
    { radius: towerRadiusAt(bottom), height: bottom },
    { radius: towerRadiusAt(top), height: top },
  ]
  lathe(parts.structure, LANGE_JAN_BASE, profile, SEGMENTS, color)
}

function addFoot(parts: PocketParts) {
  const plinth: LatheStep[] = [
    { radius: 0.62, height: -0.05 },
    { radius: 0.62, height: PLINTH_HEIGHT },
    { radius: FOOT_RADIUS, height: PLINTH_HEIGHT },
  ]
  lathe(parts.structure, LANGE_JAN_BASE, plinth, SEGMENTS, COLORS.plinth)
  const foot: LatheStep[] = [
    { radius: FOOT_RADIUS, height: PLINTH_HEIGHT },
    { radius: FOOT_RADIUS, height: FOOT_TOP },
    { radius: FOOT_RADIUS + 0.03, height: FOOT_TOP },
    { radius: FOOT_RADIUS + 0.03, height: FOOT_TOP + 0.05 },
    { radius: towerRadiusAt(FOOT_TOP), height: FOOT_TOP + 0.05 },
  ]
  lathe(parts.structure, LANGE_JAN_BASE, foot, SEGMENTS, COLORS.foot)
}

function wallPointAt(height: number, facing: UnitPoint): UnitPoint {
  const radius = towerRadiusAt(height) * Math.cos(Math.PI / SEGMENTS)
  return [LANGE_JAN_BASE[0] + facing[0] * radius, LANGE_JAN_BASE[1] + facing[1] * radius]
}

function addOpenings(parts: PocketParts) {
  for (const facing of [SOUTH, NORTH]) {
    for (const height of WINDOW_HEIGHTS) {
      addArchedWindow(
        parts.details,
        { centre: wallPointAt(height, facing), facing, bottom: height, width: 0.1, height: 0.2, surround: 0.025 },
        { pane: COLORS.window, surround: COLORS.trim },
      )
    }
  }
  const doorCentre: UnitPoint = [LANGE_JAN_BASE[0], LANGE_JAN_BASE[1] - FOOT_RADIUS * Math.cos(Math.PI / SEGMENTS)]
  addArchedWindow(
    parts.details,
    { centre: doorCentre, facing: SOUTH, bottom: PLINTH_HEIGHT + 0.02, width: 0.2, height: 0.42, surround: 0.04 },
    { pane: COLORS.door, surround: COLORS.trim },
  )
}

function addGallery(parts: PocketParts) {
  const corbel: LatheStep[] = [
    { radius: TOP_RADIUS, height: TOWER_HEIGHT - 0.16 },
    { radius: GALLERY_RADIUS, height: GALLERY_DECK - 0.04 },
    { radius: GALLERY_RADIUS, height: GALLERY_DECK },
    { radius: LANTERN_RADIUS + 0.04, height: GALLERY_DECK },
  ]
  lathe(parts.structure, LANGE_JAN_BASE, corbel, SEGMENTS, COLORS.white)
  const postCentres = circleRing(LANGE_JAN_BASE, GALLERY_RADIUS - 0.03, RAILING_POST_COUNT, 0)
  postCentres.forEach((centre) =>
    prism(parts.structure, frameAt(centre, 0.012, 0.012), GALLERY_DECK, GALLERY_DECK + RAILING_HEIGHT, COLORS.railing, COLORS.railing),
  )
  const rail = [
    { radius: GALLERY_RADIUS - 0.01, height: GALLERY_DECK + RAILING_HEIGHT - 0.03 },
    { radius: GALLERY_RADIUS - 0.01, height: GALLERY_DECK + RAILING_HEIGHT },
  ]
  lathe(parts.structure, LANGE_JAN_BASE, rail, SEGMENTS, COLORS.railing)
}

function addLantern(parts: PocketParts) {
  const base = [
    { radius: LANTERN_RADIUS + 0.03, height: GALLERY_DECK },
    { radius: LANTERN_RADIUS + 0.03, height: LANTERN_BOTTOM },
  ]
  lathe(parts.structure, LANGE_JAN_BASE, base, LANTERN_SEGMENTS, COLORS.lanternFrame)
  lathe(
    parts.structure,
    LANGE_JAN_BASE,
    [
      { radius: LANTERN_RADIUS, height: LANTERN_BOTTOM },
      { radius: LANTERN_RADIUS, height: LANTERN_TOP },
    ],
    LANTERN_SEGMENTS,
    COLORS.glass,
  )
  circleRing(LANGE_JAN_BASE, LANTERN_RADIUS + 0.005, LANTERN_SEGMENTS, 0).forEach((centre) => {
    prism(parts.structure, frameAt(centre, 0.014, 0.014), LANTERN_BOTTOM, LANTERN_TOP, COLORS.lanternFrame, COLORS.lanternFrame)
  })
  const dome: LatheStep[] = [
    { radius: LANTERN_RADIUS + 0.07, height: LANTERN_TOP },
    { radius: LANTERN_RADIUS + 0.06, height: LANTERN_TOP + 0.05 },
    { radius: LANTERN_RADIUS - 0.02, height: LANTERN_TOP + 0.2 },
    { radius: 0.07, height: LANTERN_TOP + 0.32 },
    { radius: 0.05, height: LANTERN_TOP + 0.34 },
  ]
  lathe(parts.structure, LANGE_JAN_BASE, dome, LANTERN_SEGMENTS, COLORS.dome)
  const ventilator = [
    { radius: 0.05, height: LANTERN_TOP + 0.34 },
    { radius: 0.07, height: LANTERN_TOP + 0.39 },
    { radius: 0.04, height: LANTERN_TOP + 0.45 },
    { radius: 0, height: LANTERN_TOP + 0.62 },
  ]
  lathe(parts.structure, LANGE_JAN_BASE, ventilator, 6, COLORS.lanternFrame)
}

export function addLangeJan(parts: PocketParts) {
  asEntity('building', () => {
    addFoot(parts)
    addTowerSection(parts, FOOT_TOP + 0.05, BAND_BOTTOM, COLORS.white)
    addTowerSection(parts, BAND_BOTTOM, BAND_TOP, COLORS.band)
    addTowerSection(parts, BAND_TOP, TOWER_HEIGHT, COLORS.white)
    addOpenings(parts)
    addGallery(parts)
    addLantern(parts)
  })
}
