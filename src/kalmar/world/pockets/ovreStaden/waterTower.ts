import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { circleRing, pointFromFrame } from '../../../buildings/orientedFrame'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBlossomTree, addDiscPad, addTree, frameAt, LAWN_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const SEGMENT_COUNT = 8
const FOOTPRINT_RADIUS = 0.9
const BASE_RADIUS = 0.48
const SHAFT_TOP_RADIUS = 0.42
const SHAFT_TOP = 4.6
const FRIEZE_TOP = 4.95
const PARAPET_TOP = 5.35
const WINDOW_COLUMN_COUNT = 5
const WINDOW_ROW_BOTTOMS = [0.9, 1.7, 2.5, 3.3]
const MERLON_COUNT = 8
const FACE_CENTRE_OFFSET_DEGREES = 22.5

const COLORS = {
  grass: new Color('#8fd069'),
  brick: new Color('#a45742'),
  paleBand: new Color('#c9b896'),
  window: new Color('#33414d'),
  stoneGate: new Color('#c9b9a0'),
}

function addShaft(parts: PocketParts, centre: UnitPoint) {
  lathe(parts.structure, centre, [{ radius: BASE_RADIUS + 0.05, height: -0.1 }, { radius: SHAFT_TOP_RADIUS, height: SHAFT_TOP }], SEGMENT_COUNT, COLORS.brick)
  const crown = [
    { radius: SHAFT_TOP_RADIUS, height: SHAFT_TOP },
    { radius: SHAFT_TOP_RADIUS + 0.08, height: SHAFT_TOP + 0.1 },
    { radius: SHAFT_TOP_RADIUS + 0.08, height: FRIEZE_TOP },
  ]
  lathe(parts.structure, centre, crown, SEGMENT_COUNT, COLORS.paleBand)
  lathe(parts.structure, centre, [{ radius: SHAFT_TOP_RADIUS + 0.12, height: FRIEZE_TOP }, { radius: SHAFT_TOP_RADIUS + 0.12, height: PARAPET_TOP - 0.2 }], SEGMENT_COUNT, COLORS.brick)
  lathe(parts.structure, centre, [{ radius: SHAFT_TOP_RADIUS + 0.12, height: PARAPET_TOP - 0.2 }, { radius: 0, height: PARAPET_TOP - 0.2 }], SEGMENT_COUNT, COLORS.brick)
}

function addMerlons(parts: PocketParts, centre: UnitPoint) {
  for (let merlonIndex = 0; merlonIndex < MERLON_COUNT; merlonIndex++) {
    const headingDegrees = (merlonIndex * 360) / MERLON_COUNT + FACE_CENTRE_OFFSET_DEGREES
    const frame = frameAt(centre, 1, 1, headingDegrees)
    const point = pointFromFrame(frame, (SHAFT_TOP_RADIUS + 0.12) * 0.92 - 0.04, 0)
    prism(parts.structure, frameAt(point, 0.05, 0.1, headingDegrees), PARAPET_TOP - 0.2, PARAPET_TOP, COLORS.brick, COLORS.brick)
  }
}

function addWindowSlits(parts: PocketParts, centre: UnitPoint) {
  for (let columnIndex = 0; columnIndex < WINDOW_COLUMN_COUNT; columnIndex++) {
    const headingDegrees = columnIndex * (360 / WINDOW_COLUMN_COUNT) + FACE_CENTRE_OFFSET_DEGREES
    const frame = frameAt(centre, 1, 1, headingDegrees)
    WINDOW_ROW_BOTTOMS.forEach((bottom) => {
      const shaftRadius = BASE_RADIUS - ((BASE_RADIUS - SHAFT_TOP_RADIUS) * bottom) / SHAFT_TOP
      const point = pointFromFrame(frame, shaftRadius * 0.92 + 0.01, 0)
      prism(parts.structure, frameAt(point, 0.035, 0.03, headingDegrees), bottom, bottom + 0.42, COLORS.window, COLORS.window)
    })
  }
}

function addAnnexAndGate(parts: PocketParts, centre: UnitPoint) {
  const annexFrame = frameAt([centre[0] - 1.1, centre[1] + 0.1], 0.6, 0.45)
  prism(parts.structure, annexFrame, 0, 0.8, COLORS.brick, COLORS.paleBand)
  prism(parts.structure, frameAt([centre[0] - 1.1, centre[1] - 0.7], 0.2, 0.2), 0, 1.0, COLORS.stoneGate, COLORS.stoneGate)
  prism(parts.structure, frameAt([centre[0] - 1.8, centre[1] - 0.7], 0.2, 0.2), 0, 1.0, COLORS.stoneGate, COLORS.stoneGate)
  parts.footprints.push(...buildingFootprints([[centre[0] - 1.7, centre[1] - 0.35], [centre[0] - 0.5, centre[1] - 0.35], [centre[0] - 0.5, centre[1] + 0.55], [centre[0] - 1.7, centre[1] + 0.55]]))
}

function addMoatTrees(parts: PocketParts, centre: UnitPoint) {
  addBlossomTree(parts, [centre[0] - 2.9, centre[1] + 0.9], 4101)
  addTree(parts, [centre[0] + 0.4, centre[1] - 2.5], 4102)
}

export function addWaterTower(parts: PocketParts, centre: UnitPoint) {
  asEntity('building', () => {
    addDiscPad(parts.details, centre, 1.8, LAWN_LIFT, COLORS.grass)
    addShaft(parts, centre)
    addMerlons(parts, centre)
    addWindowSlits(parts, centre)
    addAnnexAndGate(parts, centre)
    addMoatTrees(parts, centre)
    parts.footprints.push(...buildingFootprints(circleRing(centre, FOOTPRINT_RADIUS, SEGMENT_COUNT, 0)))
  })
}
