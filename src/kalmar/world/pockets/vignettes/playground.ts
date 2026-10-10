import { Color } from 'three'
import { pyramidRoof } from '../../../buildings/primitives'
import { rectangleRing } from '../../../buildings/orientedFrame'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addDiscPad, addMeadowGrass, addPad, addTree, frameAt, LAWN_LIFT, SAND_LIFT } from '../../decor'
import { addBarrel, addFence, addSignpost } from '../../furniture'
import { addSlantedBox } from '../../slantedBox'
import { beam, box, dome, localSpace } from '../../propShapes'
import type { PocketParts } from '../../pocketKit'
import { vignette } from './shared'

const SAND = new Color('#ecd9a8')
const FRAME_RED = new Color('#d9544c')
const FRAME_BLUE = new Color('#3b8ed0')
const WOOD = new Color('#b08358')
const WOOD_DARK = new Color('#8a5f3c')
const SLIDE_YELLOW = new Color('#f2c14e')
const SLIDE_RAIL = new Color('#d9a02e')
const CHAIN = new Color('#8b9097')
const SWING_SEAT = new Color('#2fa59a')
const ROPE = new Color('#e0c068')
const SEESAW_BOARD = new Color('#f2b630')
const HOPSCOTCH_COLORS = ['#f06a8b', '#f5c542', '#4fa3e0', '#7bbf5a'].map((hex) => new Color(hex))
const BALL = new Color('#d9544c')
const PLATFORM_HEIGHT = 0.95

function addSwingSet(structure: TriangleSoup, centre: UnitPoint) {
  const space = localSpace(centre, 0)
  const barHeight = 1.9
  for (const side of [-1, 1]) {
    beam(structure, space.position(side * 1.2, 0.45, 0), space.position(side * 1.2, 0, barHeight), 0.05, FRAME_RED)
    beam(structure, space.position(side * 1.2, -0.45, 0), space.position(side * 1.2, 0, barHeight), 0.05, FRAME_RED)
  }
  beam(structure, space.position(-1.2, 0, barHeight), space.position(1.2, 0, barHeight), 0.06, FRAME_RED)
  for (const seatAlong of [-0.5, 0.5]) {
    for (const chain of [-0.16, 0.16]) beam(structure, space.position(seatAlong + chain, 0, barHeight), space.position(seatAlong + chain, 0, 0.5), 0.012, CHAIN)
    box(structure, space, { along: seatAlong, across: 0, halfLength: 0.2, halfWidth: 0.09, bottom: 0.44, top: 0.5 }, SWING_SEAT)
  }
}

function addSlide(structure: TriangleSoup, centre: UnitPoint) {
  const space = localSpace(centre, 0)
  box(structure, space, { along: 0, across: 0, halfLength: 0.42, halfWidth: 0.42, bottom: PLATFORM_HEIGHT - 0.06, top: PLATFORM_HEIGHT }, WOOD)
  for (const along of [-0.38, 0.38]) {
    for (const across of [-0.38, 0.38]) box(structure, space, { along, across, halfLength: 0.04, halfWidth: 0.04, bottom: 0, top: 1.75 }, FRAME_BLUE)
  }
  pyramidRoof(structure, rectangleRing(space.frame(0, 0, 0.42, 0.42)), 1.75, 0.4, 0.15, FRAME_RED)
  addSlantedBox(structure, { start: space.point(0.42, 0), end: space.point(1.9, 0), halfWidth: 0.22, bottomHeightAt: (point) => Math.max(0, (PLATFORM_HEIGHT - 0.06) * (1 - (point[0] - space.point(0.42, 0)[0]) / 1.48)), topHeightAt: (point) => Math.max(0.05, PLATFORM_HEIGHT * (1 - (point[0] - space.point(0.42, 0)[0]) / 1.48)), sideColor: SLIDE_RAIL, topColor: SLIDE_YELLOW })
  for (const step of [0.2, 0.4, 0.6, 0.8]) box(structure, space, { along: -0.42, across: 0, halfLength: 0.03, halfWidth: 0.2, bottom: step * PLATFORM_HEIGHT, top: step * PLATFORM_HEIGHT + 0.04 }, WOOD_DARK)
}

function addSandbox(parts: PocketParts, centre: UnitPoint) {
  const space = localSpace(centre, 10)
  box(parts.structure, space, { along: 0, across: 0, halfLength: 0.8, halfWidth: 0.8, bottom: 0, top: 0.1 }, SAND)
  for (const side of [-1, 1]) {
    box(parts.structure, space, { along: 0, across: side * 0.8, halfLength: 0.88, halfWidth: 0.08, bottom: 0, top: 0.2 }, WOOD)
    box(parts.structure, space, { along: side * 0.8, across: 0, halfLength: 0.08, halfWidth: 0.72, bottom: 0, top: 0.2 }, WOOD)
  }
  dome(parts.details, space.point(-0.3, 0.2), 0.22, 0.1, SAND.clone().multiplyScalar(0.9))
  box(parts.details, space, { along: 0.3, across: -0.2, halfLength: 0.08, halfWidth: 0.08, bottom: 0.1, top: 0.2 }, FRAME_BLUE)
}

function addClimbingFrame(structure: TriangleSoup, centre: UnitPoint) {
  const space = localSpace(centre, -20)
  const corners: [number, number][] = [[-0.8, -0.5], [0.8, -0.5], [0.8, 0.5], [-0.8, 0.5]]
  for (const [along, across] of corners) box(structure, space, { along, across, halfLength: 0.05, halfWidth: 0.05, bottom: 0, top: 1.5 }, WOOD_DARK)
  for (const across of [-0.5, 0.5]) beam(structure, space.position(-0.8, across, 1.45), space.position(0.8, across, 1.45), 0.04, WOOD)
  beam(structure, space.position(-0.8, -0.5, 1.45), space.position(-0.8, 0.5, 1.45), 0.04, WOOD)
  beam(structure, space.position(0.8, -0.5, 1.45), space.position(0.8, 0.5, 1.45), 0.04, WOOD)
  box(structure, space, { along: -0.4, across: 0, halfLength: 0.4, halfWidth: 0.5, bottom: 0.6, top: 0.66 }, WOOD)
  for (const across of [-0.3, 0, 0.3]) beam(structure, space.position(0.8, across, 1.45), space.position(1.9, across, 0.05), 0.015, ROPE)
  for (const step of [0.25, 0.5, 0.75]) beam(structure, space.position(0.8 + step * 1.1, -0.3, 1.45 - step * 1.4), space.position(0.8 + step * 1.1, 0.3, 1.45 - step * 1.4), 0.015, ROPE)
}

function addSeesaw(structure: TriangleSoup, centre: UnitPoint) {
  const space = localSpace(centre, 90)
  box(structure, space, { along: 0, across: 0, halfLength: 0.06, halfWidth: 0.1, bottom: 0, top: 0.3 }, FRAME_BLUE)
  beam(structure, space.position(-0.8, 0, 0.18), space.position(0.8, 0, 0.5), 0.07, SEESAW_BOARD)
}

function addHopscotch(details: TriangleSoup, start: UnitPoint) {
  const space = localSpace(start, 0)
  HOPSCOTCH_COLORS.forEach((color, step) => addPad(details, space.frame(step * 0.4, 0, 0.17, 0.17), LAWN_LIFT + 0.01, color))
}

function build(parts: PocketParts) {
  addDiscPad(parts.details, [0, 0.2], 3.4, SAND_LIFT, SAND)
  addSwingSet(parts.structure, [-1.7, 1.9])
  addSlide(parts.structure, [1.4, 1.7])
  addSandbox(parts, [-0.7, -0.5])
  addClimbingFrame(parts.structure, [1.7, -1.1])
  addSeesaw(parts.structure, [-2.4, -1.6])
  addHopscotch(parts.details, [-1.8, -3.5])
  dome(parts.structure, [0.6, -2.1], 0.14, 0, BALL)
  addFence(parts.structure, [[-3.6, -2.9], [-3.7, 2.8], [-1, 4.1]], 'wood')
  addFence(parts.structure, [[1.6, 4.1], [3.7, 3], [3.8, -0.6]], 'wood')
  addBench(parts.structure, [-3.1, 0.7], 90)
  addBench(parts.structure, [3.2, 1.6], -90)
  addBarrel(parts.structure, [3.1, -2.6])
  addSignpost(parts.structure, [1.4, -3.9], 120)
  ;[[-4.1, 3.3], [4.2, 3.4], [4.3, -2], [-4.3, -3]].forEach((point, index) => addTree(parts, point as UnitPoint, 8700 + index * 13))
  addMeadowGrass(parts, frameAt([0, 0], 4.5, 4.5), 80, 8701)
}

export const playground = vignette(4.8, build)
