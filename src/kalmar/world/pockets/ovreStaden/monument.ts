import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addDiscPad, addPad, addTree, frameAt, LAWN_LIFT, PLAZA_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { addTerrace } from '../../terraces'
import { addTerraceRamp, addTerraceTopPad } from '../shared/terraceRamp'

const CONCRETE = new Color('#8e8478')
const BRONZE = new Color('#8a5a3c')
const PATINA = new Color('#4f7f6a')
const LAWN = new Color('#8fd069')
const GRAVEL = new Color('#cbb98e')
const COBBLES = new Color('#8c8a84')
const WALL_HEIGHT = 2.2
const TERRACE_HEIGHT = 0.4
const TERRACE_HALF_LENGTH = 2.4
const TERRACE_HALF_WIDTH = 0.95
const TERRACE_NORTH_OFFSET = -1
const TERRACE_FRONT_NORTH_OFFSET = TERRACE_NORTH_OFFSET + TERRACE_HALF_WIDTH
const RAMP_EAST_OFFSET = 1.9
const RAMP_RUN = 1.2
const RAMP_COLOR = new Color('#a6c27a')
const TERRACE_TOP = new Color('#8fd069')
const WALL_PANELS = [
  { eastOffset: -1.35, northOffset: -1.35, headingDegrees: 8 },
  { eastOffset: 0, northOffset: -1.5, headingDegrees: 0 },
  { eastOffset: 1.35, northOffset: -1.35, headingDegrees: -8 },
]
const FIGURE_COUNT = 11
const FIGURE_ARC_RADIUS = 1.5
const FIGURE_ARC_DEGREES = 130

function addWall(parts: PocketParts, centre: UnitPoint) {
  WALL_PANELS.forEach((panel) => {
    const panelCentre: UnitPoint = [centre[0] + panel.eastOffset, centre[1] + panel.northOffset]
    prism(parts.structure, frameAt(panelCentre, 0.65, 0.16, panel.headingDegrees), TERRACE_HEIGHT, TERRACE_HEIGHT + WALL_HEIGHT, CONCRETE, CONCRETE)
  })
}

function figurePoint(centre: UnitPoint, figureIndex: number): UnitPoint {
  const fraction = figureIndex / (FIGURE_COUNT - 1) - 0.5
  const angle = (fraction * FIGURE_ARC_DEGREES * Math.PI) / 180
  return [centre[0] + Math.sin(angle) * FIGURE_ARC_RADIUS, centre[1] - 0.9 + Math.cos(angle) * 0.35]
}

function raised(profile: { radius: number; height: number }[]) {
  return profile.map((ring) => ({ radius: ring.radius, height: ring.height + TERRACE_HEIGHT }))
}

function addFigure(parts: PocketParts, point: UnitPoint, isCrowned: boolean) {
  const height = isCrowned ? 1.3 : 1.05
  const color = isCrowned ? PATINA : BRONZE
  const robe = [{ radius: 0.15, height: 0 }, { radius: 0.12, height: height * 0.6 }, { radius: 0.1, height: height * 0.85 }, { radius: 0.08, height: height * 0.9 }]
  lathe(parts.structure, point, raised(robe), 6, color)
  lathe(parts.structure, point, raised([{ radius: 0.08, height: height * 0.9 }, { radius: 0.09, height: height * 0.96 }, { radius: 0.06, height: height }, { radius: 0, height: height + 0.03 }]), 6, color)
}

function addFigureGroup(parts: PocketParts, centre: UnitPoint) {
  const middleIndex = Math.floor(FIGURE_COUNT / 2)
  for (let figureIndex = 0; figureIndex < FIGURE_COUNT; figureIndex++) {
    addFigure(parts, figurePoint(centre, figureIndex), figureIndex === middleIndex)
  }
}

function addGroundAndPark(parts: PocketParts, centre: UnitPoint) {
  addPad(parts.details, frameAt([centre[0], centre[1] + 0.3], 3.2, 2.3), LAWN_LIFT, LAWN)
  addPad(parts.details, frameAt([centre[0], centre[1] + 0.6], 2.4, 0.7), PLAZA_LIFT, GRAVEL)
  addDiscPad(parts.details, [centre[0], centre[1] - 0.9], 1.9, PLAZA_LIFT, COBBLES)
  addBench(parts.structure, [centre[0] + 2.3, centre[1] + 1.5], 0)
  addTree(parts, [centre[0] - 3.3, centre[1] - 1.4], 4203)
  addTree(parts, [centre[0] - 1.4, centre[1] - 3.4], 4204)
}

function addMonumentTerrace(parts: PocketParts, centre: UnitPoint) {
  const frame = frameAt([centre[0], centre[1] + TERRACE_NORTH_OFFSET], TERRACE_HALF_LENGTH, TERRACE_HALF_WIDTH)
  addTerrace(parts, { frame, height: TERRACE_HEIGHT, topColor: TERRACE_TOP, stairs: [] })
  addTerraceTopPad(parts, frame, TERRACE_HEIGHT, TERRACE_TOP)
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
  addTerraceRamp(parts, {
    foot: [centre[0] + RAMP_EAST_OFFSET, centre[1] + TERRACE_FRONT_NORTH_OFFSET + RAMP_RUN],
    top: [centre[0] + RAMP_EAST_OFFSET, centre[1] + TERRACE_FRONT_NORTH_OFFSET],
    halfWidth: 0.45,
    height: TERRACE_HEIGHT,
    color: RAMP_COLOR,
  })
}

export function terraceTopRoute(centre: UnitPoint): UnitPoint[] {
  const frontNorthing = centre[1] + TERRACE_FRONT_NORTH_OFFSET
  return [
    [centre[0] + RAMP_EAST_OFFSET, frontNorthing + RAMP_RUN + 0.8],
    [centre[0] + RAMP_EAST_OFFSET, frontNorthing + RAMP_RUN / 2],
    [centre[0] + RAMP_EAST_OFFSET, frontNorthing - 0.25],
  ]
}

export function addUnionMonument(parts: PocketParts, centre: UnitPoint) {
  addGroundAndPark(parts, centre)
  addMonumentTerrace(parts, centre)
  addWall(parts, centre)
  addFigureGroup(parts, centre)
}
