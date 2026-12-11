import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { addArchedWindow } from '../../../buildings/archedWindow'
import { addFlagPole } from '../../../buildings/castleProps'
import { buildingFootprints } from '../../../buildings/footprints'
import { circleRing } from '../../../buildings/orientedFrame'
import { lathe, prism, type LatheStep } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBlossomTree, addDiscPad, addTree, frameAt, LAWN_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const SEGMENT_COUNT = 16
const FOOTPRINT_RADIUS = 0.9
const BASE_RADIUS = 0.5
const SHAFT_TOP_RADIUS = 0.43
const SHAFT_TOP = 5.4
const FRIEZE_TOP = 5.85
const CROWN_RADIUS = SHAFT_TOP_RADIUS + 0.1
const PARAPET_BOTTOM = FRIEZE_TOP + 0.08
const PARAPET_TOP = PARAPET_BOTTOM + 0.3
const MERLON_HEIGHT = 0.22
const PALE_BAND_HEIGHTS = [0.35, 1.6, 2.9, 4.2]
const WINDOW_COLUMN_COUNT = 5
const WINDOW_ROW_BOTTOMS = [0.9, 2.15, 3.45, 4.55]
const ARCADE_BOTTOM = SHAFT_TOP + 0.12
const CORBEL_COUNT = 16
const FLAG_HEADINGS = [0.6, 3.7]
const FLAG_DIRECTION: UnitPoint = [1, 0]

const COLORS = {
  grass: new Color('#8fd069'),
  brick: new Color('#a45742'),
  brickShade: new Color('#7d4231'),
  paleBand: new Color('#c9b9a0'),
  window: new Color('#2b3540'),
  stoneGate: new Color('#c9b9a0'),
}

function shaftRadiusAt(height: number) {
  return BASE_RADIUS - ((BASE_RADIUS - SHAFT_TOP_RADIUS) * height) / SHAFT_TOP
}

function facingAt(angle: number): UnitPoint {
  return [Math.cos(angle), Math.sin(angle)]
}

function wallPoint(centre: UnitPoint, angle: number, radius: number): UnitPoint {
  const facing = facingAt(angle)
  return [centre[0] + facing[0] * radius, centre[1] + facing[1] * radius]
}

function facetAngle(facetIndex: number) {
  return ((facetIndex + 0.5) / SEGMENT_COUNT) * Math.PI * 2
}

function addShaft(parts: PocketParts, centre: UnitPoint) {
  lathe(
    parts.structure,
    centre,
    [
      { radius: BASE_RADIUS + 0.05, height: -0.1 },
      { radius: SHAFT_TOP_RADIUS, height: SHAFT_TOP },
    ],
    SEGMENT_COUNT,
    COLORS.brick,
  )
  for (const height of PALE_BAND_HEIGHTS) {
    const radius = shaftRadiusAt(height) + 0.015
    lathe(
      parts.structure,
      centre,
      [
        { radius, height },
        { radius, height: height + 0.07 },
      ],
      SEGMENT_COUNT,
      COLORS.paleBand,
    )
  }
}

function addCrown(parts: PocketParts, centre: UnitPoint) {
  const frieze: LatheStep[] = [
    { radius: SHAFT_TOP_RADIUS, height: SHAFT_TOP },
    { radius: SHAFT_TOP_RADIUS + 0.04, height: SHAFT_TOP + 0.05 },
    { radius: SHAFT_TOP_RADIUS + 0.04, height: FRIEZE_TOP },
  ]
  lathe(parts.structure, centre, frieze, SEGMENT_COUNT, COLORS.brick)
  const cornice: LatheStep[] = [
    { radius: SHAFT_TOP_RADIUS + 0.04, height: FRIEZE_TOP },
    { radius: CROWN_RADIUS, height: PARAPET_BOTTOM },
  ]
  lathe(parts.structure, centre, cornice, SEGMENT_COUNT, COLORS.paleBand)
  const parapet: LatheStep[] = [
    { radius: CROWN_RADIUS, height: PARAPET_BOTTOM },
    { radius: CROWN_RADIUS, height: PARAPET_TOP },
    { radius: 0, height: PARAPET_TOP },
  ]
  lathe(parts.structure, centre, parapet, SEGMENT_COUNT, COLORS.brick)
}

function addArcadeFrieze(parts: PocketParts, centre: UnitPoint) {
  const radius = (SHAFT_TOP_RADIUS + 0.04) * Math.cos(Math.PI / SEGMENT_COUNT)
  for (let facet = 0; facet < SEGMENT_COUNT; facet++) {
    const angle = facetAngle(facet)
    addArchedWindow(
      parts.details,
      { centre: wallPoint(centre, angle, radius), facing: facingAt(angle), bottom: ARCADE_BOTTOM, width: 0.1, height: 0.22, surround: 0.025 },
      { pane: COLORS.brickShade, surround: COLORS.paleBand },
    )
  }
}

function addCorbelsAndMerlons(parts: PocketParts, centre: UnitPoint) {
  for (let index = 0; index < CORBEL_COUNT; index++) {
    const angle = (index / CORBEL_COUNT) * Math.PI * 2
    const headingDegrees = (angle * 180) / Math.PI
    prism(
      parts.structure,
      frameAt(wallPoint(centre, angle, CROWN_RADIUS - 0.06), 0.06, 0.035, headingDegrees),
      FRIEZE_TOP - 0.12,
      PARAPET_BOTTOM,
      COLORS.paleBand,
      COLORS.paleBand,
    )
    if (index % 2 === 1) continue
    prism(
      parts.structure,
      frameAt(wallPoint(centre, angle, CROWN_RADIUS - 0.05), 0.05, 0.08, headingDegrees),
      PARAPET_TOP,
      PARAPET_TOP + MERLON_HEIGHT,
      COLORS.brick,
      COLORS.paleBand,
    )
  }
}

function addWindowSlits(parts: PocketParts, centre: UnitPoint) {
  for (let column = 0; column < WINDOW_COLUMN_COUNT; column++) {
    const angle = facetAngle(Math.round((column * SEGMENT_COUNT) / WINDOW_COLUMN_COUNT))
    for (const bottom of WINDOW_ROW_BOTTOMS) {
      const radius = shaftRadiusAt(bottom) * Math.cos(Math.PI / SEGMENT_COUNT)
      addArchedWindow(
        parts.details,
        { centre: wallPoint(centre, angle, radius), facing: facingAt(angle), bottom, width: 0.07, height: 0.42, surround: 0.02 },
        { pane: COLORS.window, surround: COLORS.paleBand },
      )
    }
  }
}

function addFlags(parts: PocketParts, centre: UnitPoint) {
  for (const angle of FLAG_HEADINGS) addFlagPole(parts.details, wallPoint(centre, angle, CROWN_RADIUS - 0.12), PARAPET_TOP, PARAPET_TOP + 0.9, FLAG_DIRECTION)
}

function addAnnexAndGate(parts: PocketParts, centre: UnitPoint) {
  const annexFrame = frameAt([centre[0] - 1.1, centre[1] + 0.1], 0.6, 0.45)
  prism(parts.structure, annexFrame, 0, 0.8, COLORS.brick, COLORS.paleBand)
  prism(parts.structure, frameAt([centre[0] - 1.1, centre[1] + 0.1], 0.64, 0.49), 0.8, 0.88, COLORS.paleBand, COLORS.paleBand)
  prism(parts.structure, frameAt([centre[0] - 1.1, centre[1] - 0.7], 0.2, 0.2), 0, 1.0, COLORS.stoneGate, COLORS.stoneGate)
  prism(parts.structure, frameAt([centre[0] - 1.8, centre[1] - 0.7], 0.2, 0.2), 0, 1.0, COLORS.stoneGate, COLORS.stoneGate)
  parts.footprints.push(
    ...buildingFootprints([
      [centre[0] - 1.7, centre[1] - 0.35],
      [centre[0] - 0.5, centre[1] - 0.35],
      [centre[0] - 0.5, centre[1] + 0.55],
      [centre[0] - 1.7, centre[1] + 0.55],
    ]),
  )
}

function addMoatTrees(parts: PocketParts, centre: UnitPoint) {
  addBlossomTree(parts, [centre[0] - 2.9, centre[1] + 0.9], 4101)
  addTree(parts, [centre[0] + 0.4, centre[1] - 2.5], 4102)
}

export function addWaterTower(parts: PocketParts, centre: UnitPoint) {
  asEntity('building', () => {
    addDiscPad(parts.details, centre, 1.8, LAWN_LIFT, COLORS.grass)
    addShaft(parts, centre)
    addCrown(parts, centre)
    addArcadeFrieze(parts, centre)
    addCorbelsAndMerlons(parts, centre)
    addWindowSlits(parts, centre)
    addFlags(parts, centre)
    addAnnexAndGate(parts, centre)
    addMoatTrees(parts, centre)
    parts.footprints.push(...buildingFootprints(circleRing(centre, FOOTPRINT_RADIUS, 8, 0)))
  })
}
