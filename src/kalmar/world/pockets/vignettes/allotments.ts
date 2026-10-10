import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { addHouse } from '../../../buildings/houses'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { lathe } from '../../../buildings/primitives'
import type { BuildingStyle } from '../../../buildings/palette'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBarrel, addFence, addFlagPole, addLane, addSignpost } from '../../furniture'
import { addDiscPad, addMeadowGrass, addPad, addTree, frameAt, LAWN_LIFT, SAND_LIFT } from '../../decor'
import { beam, box, dome, localSpace } from '../../propShapes'
import type { PocketParts } from '../../pocketKit'
import { vignette } from './shared'

interface Plot {
  centre: UnitPoint
  mirrorEast: 1 | -1
  mirrorNorth: 1 | -1
  facade: string
  roof: string
  vegetables: string
}

const PLOT_HALF_SIZE = 1.1
const GATE_HALF_GAP = 0.27
const PATH_HALF_WIDTH = 0.42
const COTTAGE_WALL_HEIGHT = 0.7
const PLOTS: Plot[] = [
  { centre: [-1.7, 1.7], mirrorEast: -1, mirrorNorth: 1, facade: '#a23a2a', roof: '#3f4247', vegetables: '#7bbf5a' },
  { centre: [1.7, 1.7], mirrorEast: 1, mirrorNorth: 1, facade: '#bfe0d2', roof: '#b5503c', vegetables: '#8fd06a' },
  { centre: [-1.7, -1.7], mirrorEast: -1, mirrorNorth: -1, facade: '#f2dc8c', roof: '#7a4e44', vegetables: '#5fa84f' },
  { centre: [1.7, -1.7], mirrorEast: 1, mirrorNorth: -1, facade: '#e8b4c0', roof: '#5f6670', vegetables: '#9ad07a' },
]
const GROUND_COLOR = new Color('#9a7a54')
const CABBAGE_COLORS = ['#7bbf5a', '#8e5fb0', '#d9e08c'].map((hex) => new Color(hex))
const STALK = new Color('#4f9b55')
const SUNFLOWER_PETALS = new Color('#f7c531')
const SUNFLOWER_CENTRE = new Color('#5b3a22')
const BARROW_TRAY = new Color('#3b8ed0')
const BARROW_WOOD = new Color('#a37650')
const BARROW_WHEEL = new Color('#2b2d33')

function plotPoint(plot: Plot, east: number, north: number): UnitPoint {
  return [plot.centre[0] + east * plot.mirrorEast, plot.centre[1] + north * plot.mirrorNorth]
}

function addPlotFence(parts: PocketParts, plot: Plot) {
  const h = PLOT_HALF_SIZE
  const corners: [number, number][] = [[-h, GATE_HALF_GAP], [-h, h], [h, h], [h, -h], [-h, -h], [-h, -GATE_HALF_GAP]]
  addFence(parts.structure, corners.map(([east, north]) => plotPoint(plot, east, north)), 'picket')
}

function addCottage(parts: PocketParts, plot: Plot) {
  const centre = plotPoint(plot, 0.28, 0.62)
  const outline = rectangleRing(frameAt(centre, 0.6, 0.38, 0))
  const facade = new Color(plot.facade)
  const style: BuildingStyle = { facade, plinth: new Color('#f3ecdc'), roof: new Color(plot.roof), wallHeight: COTTAGE_WALL_HEIGHT, seed: Math.floor(plot.centre[0] * 13 + plot.centre[1] * 7) + 40 }
  addHouse(parts.structure, parts.details, outline, style, { hasChimney: true, hasDoor: true, roofShape: 'gable', streetFacing: [0, -plot.mirrorNorth] })
  parts.footprints.push(...buildingFootprints(outline))
}

function addVegetableBed(parts: PocketParts, plot: Plot, bedCentre: UnitPoint, index: number) {
  const space = localSpace(bedCentre, 0)
  addPad(parts.details, space.frame(0, 0, 0.5, 0.2), SAND_LIFT, GROUND_COLOR)
  for (let step = 0; step < 5; step++) {
    const colour = step % 2 === 0 ? new Color(plot.vegetables) : CABBAGE_COLORS[(step + index) % CABBAGE_COLORS.length]
    dome(parts.details, space.point(-0.4 + step * 0.2, 0), 0.09, SAND_LIFT, colour)
  }
}

function addSunflower(parts: PocketParts, point: UnitPoint, height: number) {
  lathe(parts.details, point, [{ radius: 0.025, height: 0 }, { radius: 0.02, height }], 4, STALK)
  lathe(parts.details, point, [{ radius: 0.13, height }, { radius: 0.13, height: height + 0.03 }, { radius: 0.06, height: height + 0.05 }], 6, SUNFLOWER_PETALS)
  lathe(parts.details, point, [{ radius: 0.06, height: height + 0.05 }, { radius: 0, height: height + 0.07 }], 6, SUNFLOWER_CENTRE)
}

function addWheelbarrow(parts: PocketParts, point: UnitPoint, headingDegrees: number) {
  const space = localSpace(point, headingDegrees)
  box(parts.structure, space, { along: -0.05, across: 0, halfLength: 0.22, halfWidth: 0.14, bottom: 0.18, top: 0.3 }, BARROW_TRAY)
  for (const side of [-1, 1]) beam(parts.structure, space.position(-0.2, side * 0.12, 0.28), space.position(-0.5, side * 0.16, 0.34), 0.015, BARROW_WOOD)
  box(parts.structure, space, { along: 0.3, across: 0, halfLength: 0.07, halfWidth: 0.025, bottom: 0, top: 0.2 }, BARROW_WHEEL)
}

function addPlot(parts: PocketParts, plot: Plot, index: number) {
  addDiscPad(parts.details, plot.centre, PLOT_HALF_SIZE * 0.9, LAWN_LIFT, GROUND_COLOR.clone().lerp(new Color('#7fb069'), 0.55))
  addPlotFence(parts, plot)
  addCottage(parts, plot)
  addVegetableBed(parts, plot, plotPoint(plot, -0.3, -0.15), index)
  addVegetableBed(parts, plot, plotPoint(plot, -0.3, -0.65), index + 1)
  addSunflower(parts, plotPoint(plot, 0.85, -0.2), 1.1)
  addSunflower(parts, plotPoint(plot, 0.7, -0.45), 0.9)
  addSunflower(parts, plotPoint(plot, 0.9, -0.7), 1.2)
}

function build(parts: PocketParts) {
  addLane(parts.details, [[0, -4.6], [0, 4.2]], PATH_HALF_WIDTH, 'gravel')
  addLane(parts.details, [[-4.2, 0], [4.2, 0]], PATH_HALF_WIDTH, 'gravel')
  PLOTS.forEach((plot, index) => addPlot(parts, plot, index))
  addWheelbarrow(parts, [-0.85, 1.05], 20)
  addFlagPole(parts.structure, [0.7, 2.8])
  addBarrel(parts.structure, [-2.4, 0.85])
  addBarrel(parts.structure, [2.7, -0.75])
  addSignpost(parts.structure, [0.6, -3.7], 90)
  ;[[-4, 2.8], [4, 2.5], [-3.9, -3], [3.9, -3.2], [0, 4.4]].forEach((point, index) => addTree(parts, point as UnitPoint, 8200 + index * 11))
  addMeadowGrass(parts, frameAt([0, 0], 4.4, 4.4), 90, 8301)
}

export const allotments = vignette(4.6, build)
