import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { circleRing, pointFromFrame } from '../../../buildings/orientedFrame'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBlossomTree, addDiscPad, addTree, frameAt, LAWN_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const SEGMENT_COUNT = 10
const MOUND_TOP_HEIGHT = 0.5
const WINDOW_HEADINGS = [20, 110, 200, 290]

const COLORS = {
  grass: new Color('#8fd069'),
  brick: new Color('#c4694a'),
  crownBrick: new Color('#a3503a'),
  crownBand: new Color('#e6d9bd'),
  roof: new Color('#5b7080'),
  window: new Color('#33414d'),
}

function addMound(parts: PocketParts, centre: UnitPoint) {
  const profile = [
    { radius: 2.4, height: 0 },
    { radius: 1.75, height: 0.3 },
    { radius: 1.2, height: MOUND_TOP_HEIGHT },
    { radius: 0, height: MOUND_TOP_HEIGHT },
  ]
  lathe(parts.structure, centre, profile, SEGMENT_COUNT, COLORS.grass)
}

function addTowerBody(parts: PocketParts, centre: UnitPoint) {
  const top = MOUND_TOP_HEIGHT
  lathe(parts.structure, centre, [{ radius: 0.95, height: top - 0.1 }, { radius: 0.85, height: top + 2.7 }], SEGMENT_COUNT, COLORS.brick)
  lathe(parts.structure, centre, [{ radius: 0.85, height: top + 2.7 }, { radius: 1.35, height: top + 3.0 }, { radius: 1.35, height: top + 3.35 }], SEGMENT_COUNT, COLORS.crownBrick)
  lathe(parts.structure, centre, [{ radius: 1.35, height: top + 3.35 }, { radius: 1.4, height: top + 3.45 }, { radius: 1.4, height: top + 3.6 }, { radius: 1.1, height: top + 3.6 }], SEGMENT_COUNT, COLORS.crownBand)
  lathe(parts.structure, centre, [{ radius: 1.15, height: top + 3.6 }, { radius: 0.9, height: top + 4.1 }, { radius: 0.3, height: top + 4.8 }, { radius: 0, height: top + 5.3 }], SEGMENT_COUNT, COLORS.roof)
}

function addTowerWindows(parts: PocketParts, centre: UnitPoint) {
  WINDOW_HEADINGS.forEach((headingDegrees, index) => {
    const frame = frameAt(centre, 1, 1, headingDegrees)
    const outer = pointFromFrame(frame, 0.84, 0)
    const height = MOUND_TOP_HEIGHT + 1.2 + (index % 2) * 0.9
    prism(parts.structure, frameAt(outer, 0.04, 0.08, headingDegrees + 90), height, height + 0.4, COLORS.window, COLORS.window)
  })
}

function addMoundTrees(parts: PocketParts, centre: UnitPoint) {
  addBlossomTree(parts, [centre[0] + 3.3, centre[1] - 0.6], 4101)
  addTree(parts, [centre[0] + 1.8, centre[1] + 2.9], 4102)
  addTree(parts, [centre[0] - 2.2, centre[1] + 2.8], 4103)
}

export function addWaterTower(parts: PocketParts, centre: UnitPoint) {
  addDiscPad(parts.details, centre, 2.9, LAWN_LIFT, COLORS.grass)
  addMound(parts, centre)
  addTowerBody(parts, centre)
  addTowerWindows(parts, centre)
  addMoundTrees(parts, centre)
  parts.footprints.push(...buildingFootprints(circleRing(centre, 2.4, SEGMENT_COUNT, 0)))
}
