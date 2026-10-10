import { Color } from 'three'
import { buildingFootprints } from '../../buildings/footprints'
import { addHouse } from '../../buildings/houses'
import { rectangleRing } from '../../buildings/orientedFrame'
import { PLINTH_DARKNESS, type BuildingStyle } from '../../buildings/palette'
import { lathe } from '../../buildings/primitives'
import { levelsToHeight } from '../../projection'
import type { UnitPoint } from '../../sphericalGeometry'
import { addBench, addBlossomTree, addFlowerBed, addHedge, addMeadowGrass, addPad, addTree, frameAt, LAWN_LIFT, PLAZA_LIFT, SAND_LIFT } from '../decor'
import type { PocketKit, PocketParts } from '../pocketKit'

const GARDEN_HALF_WIDTH = 5.2
const GARDEN_FRONT = -9.5
const GATE_HALF_WIDTH = 1
const HEDGE_HALF_THICKNESS = 0.18
const BED_INSET = 0.9
const PATH_HALF_WIDTH = 0.7

const COLORS = {
  gravel: new Color('#efe3c4'),
  lawn: new Color('#8fd069'),
  stone: new Color('#cfc7b4'),
  stoneDark: new Color('#a89f8c'),
}

function manorStyle(levels: number, seed: number): BuildingStyle {
  const facade = new Color('#e8bb55')
  return { facade, plinth: facade.clone().multiplyScalar(PLINTH_DARKNESS), roof: new Color('#b5503c'), wallHeight: levelsToHeight(levels), seed }
}

function addBuildingBlock(parts: PocketParts, centre: UnitPoint, halfLength: number, halfWidth: number, headingDegrees: number, levels: number, streetFacing: UnitPoint) {
  const outline = rectangleRing(frameAt(centre, halfLength, halfWidth, headingDegrees))
  addHouse(parts.structure, parts.details, outline, manorStyle(levels, levels * 3), { hasChimney: true, hasDoor: true, roofShape: 'gable', streetFacing })
  parts.footprints.push(...buildingFootprints(outline))
}

function addManorHouse(parts: PocketParts) {
  addBuildingBlock(parts, [0, 1.6], 3.9, 1.35, 0, 3, [0, -1])
  addBuildingBlock(parts, [-3.9, -0.9], 1.2, 0.95, 90, 2, [1, 0])
  addBuildingBlock(parts, [3.9, -0.9], 1.2, 0.95, 90, 2, [-1, 0])
}

function addHedgeRun(parts: PocketParts, from: UnitPoint, to: UnitPoint) {
  const centre: UnitPoint = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]
  const halfEast = Math.abs(to[0] - from[0]) / 2
  const halfNorth = Math.abs(to[1] - from[1]) / 2
  addHedge(parts.structure, frameAt(centre, Math.max(halfEast, HEDGE_HALF_THICKNESS), Math.max(halfNorth, HEDGE_HALF_THICKNESS)))
}

function addGardenBoundary(parts: PocketParts) {
  const west = -GARDEN_HALF_WIDTH
  const east = GARDEN_HALF_WIDTH
  addHedgeRun(parts, [west, GARDEN_FRONT], [west, -1.9])
  addHedgeRun(parts, [east, GARDEN_FRONT], [east, -1.9])
  addHedgeRun(parts, [west, GARDEN_FRONT], [-GATE_HALF_WIDTH, GARDEN_FRONT])
  addHedgeRun(parts, [GATE_HALF_WIDTH, GARDEN_FRONT], [east, GARDEN_FRONT])
  addHedgeRun(parts, [west, -1.9], [-4.4, -1.9])
  addHedgeRun(parts, [4.4, -1.9], [east, -1.9])
}

function addQuadrantBeds(parts: PocketParts) {
  const middleNorth = (GARDEN_FRONT + -1.9) / 2
  const halfDepth = (-1.9 - GARDEN_FRONT) / 2 - BED_INSET
  const halfWidth = (GARDEN_HALF_WIDTH - PATH_HALF_WIDTH) / 2 - BED_INSET * 0.6
  const quadrants: UnitPoint[] = []
  for (const side of [-1, 1]) for (const row of [-1, 1]) quadrants.push([side * (PATH_HALF_WIDTH + halfWidth + 0.3), middleNorth + row * (halfDepth * 0.5 + 0.9)])
  quadrants.forEach((centre, index) => {
    addPad(parts.details, frameAt(centre, halfWidth, halfDepth * 0.5 + 0.1), LAWN_LIFT + 0.004, COLORS.lawn)
    addFlowerBed(parts, frameAt(centre, halfWidth * 0.6, halfDepth * 0.28), 8100 + index)
    addHedge(parts.structure, frameAt([centre[0], centre[1] - halfDepth * 0.5 - 0.1], halfWidth, 0.1), 0.35)
    addHedge(parts.structure, frameAt([centre[0], centre[1] + halfDepth * 0.5 + 0.1], halfWidth, 0.1), 0.35)
  })
}

function addSundial(parts: PocketParts) {
  const centre: UnitPoint = [0, (GARDEN_FRONT - 1.9) / 2]
  addPad(parts.details, frameAt(centre, 1.1, 1.1), PLAZA_LIFT, COLORS.gravel)
  lathe(parts.structure, centre, [{ radius: 0.5, height: 0 }, { radius: 0.4, height: 0.3 }, { radius: 0.15, height: 0.4 }, { radius: 0.15, height: 0.8 }, { radius: 0.4, height: 0.9 }, { radius: 0.4, height: 0.96 }, { radius: 0, height: 0.96 }], 10, COLORS.stone)
}

function addGardenPaths(parts: PocketParts) {
  addPad(parts.details, frameAt([0, (GARDEN_FRONT - 1.9) / 2], PATH_HALF_WIDTH, (-1.9 - GARDEN_FRONT) / 2), SAND_LIFT, COLORS.gravel)
  addPad(parts.details, frameAt([0, (GARDEN_FRONT - 1.9) / 2], GARDEN_HALF_WIDTH - 0.3, PATH_HALF_WIDTH * 0.7), SAND_LIFT, COLORS.gravel)
  addPad(parts.details, frameAt([0, 0.2], 3.5, 0.9), SAND_LIFT, COLORS.gravel)
}

function addAppleTrees(parts: PocketParts) {
  const spots: UnitPoint[] = [[-7.6, -3.2], [-8.4, -7], [7.6, -3.4], [8.2, -7.2], [-6.8, 5], [6.6, 5.2], [0, 6.8]]
  spots.forEach((spot, index) => (index % 3 === 1 ? addBlossomTree(parts, spot, 8200 + index * 11) : addTree(parts, spot, 8200 + index * 11)))
}

function build(parts: PocketParts) {
  addManorHouse(parts)
  addGardenBoundary(parts)
  addGardenPaths(parts)
  addQuadrantBeds(parts)
  addSundial(parts)
  addBench(parts.structure, [-4.2, -6.8], 90)
  addBench(parts.structure, [4.2, -6.8], 270)
  addAppleTrees(parts)
  addMeadowGrass(parts, frameAt([0, -2], 10, 9), 140, 8301)
}

export const manor: PocketKit = { build, flatRadius: 12, waterBodies: [], places: {} }
