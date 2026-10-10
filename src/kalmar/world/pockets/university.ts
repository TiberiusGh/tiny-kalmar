import { Color } from 'three'
import { addDoor } from '../../buildings/facade'
import { rectangleRing } from '../../buildings/orientedFrame'
import { prism } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { frameAt } from '../decor'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addCampus } from './university/campus'

const MAIN_CENTRE: UnitPoint = [0, -2]
const MAIN_HALF_LENGTH = 4.6
const MAIN_HALF_WIDTH = 1.6
const MAIN_HEIGHT = 2.7
const ATRIUM_CENTRE: UnitPoint = [-0.8, 1.6]
const TOWER_CENTRE: UnitPoint = [-4.1, -2]
const TOWER_HEIGHT = 4.6

const COLORS = {
  white: new Color('#f6f4ee'),
  band: new Color('#e1ddd0'),
  glass: new Color('#9bd0ea'),
  glassDark: new Color('#6fa9cc'),
  mullion: new Color('#fbfaf5'),
  roof: new Color('#8e98a3'),
  window: new Color('#5d86a8'),
  door: new Color('#5b3b2b'),
}

function addWindowBands(parts: PocketParts, centre: UnitPoint, halfLength: number, halfWidth: number, levels: number) {
  const frame = frameAt(centre, halfLength, halfWidth)
  for (let level = 0; level < levels; level++) {
    const bottom = 0.4 + level * 0.85
    for (const side of [-1, 1]) {
      prism(parts.details, frameAt([centre[0], centre[1] + side * (halfWidth + 0.01)], halfLength - 0.35, 0.015), bottom, bottom + 0.5, COLORS.window, COLORS.window)
    }
  }
  return frame
}

function addMainBlock(parts: PocketParts) {
  const frame = frameAt(MAIN_CENTRE, MAIN_HALF_LENGTH, MAIN_HALF_WIDTH)
  prism(parts.structure, frame, -0.3, MAIN_HEIGHT, COLORS.white, COLORS.roof)
  for (const level of [1, 2]) prism(parts.details, frameAt(MAIN_CENTRE, MAIN_HALF_LENGTH + 0.03, MAIN_HALF_WIDTH + 0.03), level * 0.9 - 0.04, level * 0.9 + 0.04, COLORS.band, COLORS.band)
  addWindowBands(parts, MAIN_CENTRE, MAIN_HALF_LENGTH, MAIN_HALF_WIDTH, 3)
  const ring = rectangleRing(frame)
  addDoor(parts.details, ring[0], ring[1], 0.5, 0.8, 1.1, COLORS.door)
}

function addTower(parts: PocketParts) {
  const frame = frameAt(TOWER_CENTRE, 1.1, 1.1)
  prism(parts.structure, frame, -0.3, TOWER_HEIGHT, COLORS.white, COLORS.roof)
  addWindowBands(parts, TOWER_CENTRE, 1.1, 1.1, 5)
}

function addAtrium(parts: PocketParts) {
  const frame = frameAt(ATRIUM_CENTRE, 2.6, 1.3)
  prism(parts.structure, frame, -0.3, 3.4, COLORS.glass, COLORS.roof)
  prism(parts.details, frameAt(ATRIUM_CENTRE, 2.62, 1.32), 1.6, 1.68, COLORS.mullion, COLORS.mullion)
  prism(parts.details, frameAt(ATRIUM_CENTRE, 2.62, 1.32), 2.6, 2.68, COLORS.mullion, COLORS.mullion)
  for (let column = -5; column <= 5; column++) {
    for (const side of [-1, 1]) prism(parts.details, frameAt([ATRIUM_CENTRE[0] + column * 0.5, ATRIUM_CENTRE[1] + side * 1.33], 0.025, 0.02), 0, 3.4, COLORS.mullion, COLORS.mullion)
  }
  prism(parts.details, frameAt([ATRIUM_CENTRE[0] + 2.62, ATRIUM_CENTRE[1]], 0.02, 1.2), 0.4, 3.2, COLORS.glassDark, COLORS.glassDark)
  prism(parts.structure, frameAt([ATRIUM_CENTRE[0], ATRIUM_CENTRE[1]], 2.9, 1.6), 3.4, 3.55, COLORS.white, COLORS.white)
}

function build(parts: PocketParts) {
  addMainBlock(parts)
  addTower(parts)
  addAtrium(parts)
  addCampus(parts)
}

export const university: PocketKit = {
  build,
  flatRadius: 12,
  places: {},
  waterBodies: [
    {
      points: [[0.5, 12.4], [5.5, 11.3]],
      radii: [4.6, 4],
    },
  ],
}
