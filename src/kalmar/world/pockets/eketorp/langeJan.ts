import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

export const LANGE_JAN_BASE: UnitPoint = [0, -3.8]
const SEGMENTS = 10
const BASE_RADIUS = 0.42
const TOP_RADIUS = 0.3
const TOWER_HEIGHT = 3.7
const BAND_BOTTOM = 1.45
const BAND_TOP = 2.2
const PLINTH_HEIGHT = 0.18
const GALLERY_RADIUS = 0.48
const LANTERN_HEIGHT = 4.35
const FACET_INSET = Math.cos(Math.PI / SEGMENTS)

const COLORS = {
  white: new Color('#f4f1e8'),
  band: new Color('#1f1f1f'),
  gallery: new Color('#f4f1e8'),
  railing: new Color('#3f4a52'),
  lantern: new Color('#d8e6e8'),
  dome: new Color('#c8331f'),
  plinth: new Color('#9a9486'),
  door: new Color('#3b2a22'),
  window: new Color('#2f3a42'),
}

function towerRadiusAt(height: number) {
  return BASE_RADIUS + ((TOP_RADIUS - BASE_RADIUS) * height) / TOWER_HEIGHT
}

function addTowerSection(parts: PocketParts, bottom: number, top: number, color: Color) {
  const profile = [{ radius: towerRadiusAt(bottom), height: bottom }, { radius: towerRadiusAt(top), height: top }]
  lathe(parts.structure, LANGE_JAN_BASE, profile, SEGMENTS, color)
}

function addTowerWindows(parts: PocketParts) {
  for (const height of [0.9, 2.7, 3.2]) {
    const spot: UnitPoint = [LANGE_JAN_BASE[0], LANGE_JAN_BASE[1] - towerRadiusAt(height) * FACET_INSET]
    prism(parts.details, frameAt(spot, 0.05, 0.04), height, height + 0.17, COLORS.window, COLORS.window)
  }
  const doorSpot: UnitPoint = [LANGE_JAN_BASE[0], LANGE_JAN_BASE[1] - BASE_RADIUS * FACET_INSET]
  prism(parts.details, frameAt(doorSpot, 0.09, 0.04), PLINTH_HEIGHT, PLINTH_HEIGHT + 0.36, COLORS.door, COLORS.door)
}

function addGalleryAndLantern(parts: PocketParts) {
  const deck = [{ radius: TOP_RADIUS, height: TOWER_HEIGHT - 0.12 }, { radius: GALLERY_RADIUS, height: TOWER_HEIGHT }, { radius: GALLERY_RADIUS, height: TOWER_HEIGHT + 0.06 }, { radius: 0.2, height: TOWER_HEIGHT + 0.06 }]
  lathe(parts.structure, LANGE_JAN_BASE, deck, SEGMENTS, COLORS.gallery)
  const railing = [{ radius: GALLERY_RADIUS, height: TOWER_HEIGHT + 0.06 }, { radius: GALLERY_RADIUS, height: TOWER_HEIGHT + 0.2 }]
  lathe(parts.structure, LANGE_JAN_BASE, railing, SEGMENTS, COLORS.railing)
  lathe(parts.structure, LANGE_JAN_BASE, [{ radius: 0.2, height: TOWER_HEIGHT + 0.06 }, { radius: 0.2, height: LANTERN_HEIGHT }], SEGMENTS, COLORS.lantern)
  const dome = [{ radius: 0.27, height: LANTERN_HEIGHT }, { radius: 0.2, height: LANTERN_HEIGHT + 0.16 }, { radius: 0.05, height: LANTERN_HEIGHT + 0.3 }, { radius: 0, height: LANTERN_HEIGHT + 0.42 }]
  lathe(parts.structure, LANGE_JAN_BASE, dome, SEGMENTS, COLORS.dome)
}

export function addLangeJan(parts: PocketParts) {
  asEntity('building', () => {
    const plinth = [{ radius: 0.62, height: -0.05 }, { radius: 0.62, height: PLINTH_HEIGHT }, { radius: BASE_RADIUS + 0.02, height: PLINTH_HEIGHT + 0.02 }]
    lathe(parts.structure, LANGE_JAN_BASE, plinth, SEGMENTS, COLORS.plinth)
    addTowerSection(parts, PLINTH_HEIGHT, BAND_BOTTOM, COLORS.white)
    addTowerSection(parts, BAND_BOTTOM, BAND_TOP, COLORS.band)
    addTowerSection(parts, BAND_TOP, TOWER_HEIGHT, COLORS.white)
    addTowerWindows(parts)
    addGalleryAndLantern(parts)
  })
}
