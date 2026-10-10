import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'

export const LANGE_JAN_BASE: UnitPoint = [0, -3.8]
const SEGMENTS = 10
const BASE_RADIUS = 0.62
const TOP_RADIUS = 0.36
const GALLERY_HEIGHT = 4.2
const BAND_BOTTOM = 2.2
const BAND_TOP = 2.9
const LANTERN_HEIGHT = 4.8
const PLINTH_HEIGHT = 0.35

const COLORS = {
  white: new Color('#f4f1e8'),
  band: new Color('#1f1f1f'),
  gallery: new Color('#3f4a52'),
  lantern: new Color('#ffe9a8'),
  dome: new Color('#c8331f'),
  plinth: new Color('#b7b1a3'),
}

function towerRadiusAt(height: number) {
  return BASE_RADIUS + ((TOP_RADIUS - BASE_RADIUS) * height) / GALLERY_HEIGHT
}

function addTowerSection(parts: PocketParts, bottom: number, top: number, color: Color) {
  const profile = [{ radius: towerRadiusAt(bottom), height: bottom }, { radius: towerRadiusAt(top), height: top }]
  lathe(parts.structure, LANGE_JAN_BASE, profile, SEGMENTS, color)
}

export function addLangeJan(parts: PocketParts) {
  lathe(parts.structure, LANGE_JAN_BASE, [{ radius: 0.9, height: -0.05 }, { radius: 0.9, height: PLINTH_HEIGHT }, { radius: BASE_RADIUS + 0.04, height: PLINTH_HEIGHT + 0.05 }], SEGMENTS, COLORS.plinth)
  addTowerSection(parts, PLINTH_HEIGHT, BAND_BOTTOM, COLORS.white)
  addTowerSection(parts, BAND_BOTTOM, BAND_TOP, COLORS.band)
  addTowerSection(parts, BAND_TOP, GALLERY_HEIGHT, COLORS.white)
  const gallery = [{ radius: TOP_RADIUS, height: GALLERY_HEIGHT - 0.1 }, { radius: 0.62, height: GALLERY_HEIGHT }, { radius: 0.62, height: GALLERY_HEIGHT + 0.1 }, { radius: 0.3, height: GALLERY_HEIGHT + 0.1 }]
  lathe(parts.structure, LANGE_JAN_BASE, gallery, SEGMENTS, COLORS.gallery)
  lathe(parts.structure, LANGE_JAN_BASE, [{ radius: 0.36, height: GALLERY_HEIGHT + 0.1 }, { radius: 0.36, height: LANTERN_HEIGHT }], SEGMENTS, COLORS.lantern)
  const dome = [{ radius: 0.42, height: LANTERN_HEIGHT }, { radius: 0.3, height: LANTERN_HEIGHT + 0.25 }, { radius: 0.08, height: LANTERN_HEIGHT + 0.5 }, { radius: 0, height: LANTERN_HEIGHT + 0.65 }]
  lathe(parts.structure, LANGE_JAN_BASE, dome, SEGMENTS, COLORS.dome)
}
