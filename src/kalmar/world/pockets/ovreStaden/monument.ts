import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addDiscPad, addPad, addTree, frameAt, LAWN_LIFT, PLAZA_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const CONCRETE = new Color('#8e8478')
const BRONZE = new Color('#8a5a3c')
const PATINA = new Color('#4f7f6a')
const LAWN = new Color('#8fd069')
const GRAVEL = new Color('#cbb98e')
const COBBLES = new Color('#8c8a84')
const WALL_HEIGHT = 2.2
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
    prism(parts.structure, frameAt(panelCentre, 0.65, 0.16, panel.headingDegrees), 0, WALL_HEIGHT, CONCRETE, CONCRETE)
  })
}

function figurePoint(centre: UnitPoint, figureIndex: number): UnitPoint {
  const fraction = figureIndex / (FIGURE_COUNT - 1) - 0.5
  const angle = (fraction * FIGURE_ARC_DEGREES * Math.PI) / 180
  return [centre[0] + Math.sin(angle) * FIGURE_ARC_RADIUS, centre[1] - 0.9 + Math.cos(angle) * 0.35]
}

function addFigure(parts: PocketParts, point: UnitPoint, isCrowned: boolean) {
  const height = isCrowned ? 1.3 : 1.05
  const color = isCrowned ? PATINA : BRONZE
  const robe = [{ radius: 0.15, height: 0 }, { radius: 0.12, height: height * 0.6 }, { radius: 0.1, height: height * 0.85 }, { radius: 0.08, height: height * 0.9 }]
  lathe(parts.structure, point, robe, 6, color)
  lathe(parts.structure, point, [{ radius: 0.08, height: height * 0.9 }, { radius: 0.09, height: height * 0.96 }, { radius: 0.06, height: height }, { radius: 0, height: height + 0.03 }], 6, color)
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
  addTree(parts, [centre[0] - 2.6, centre[1] - 1.4], 4203)
  addTree(parts, [centre[0] + 2.8, centre[1] - 1.6], 4204)
}

export function addUnionMonument(parts: PocketParts, centre: UnitPoint) {
  addGroundAndPark(parts, centre)
  addWall(parts, centre)
  addFigureGroup(parts, centre)
}
