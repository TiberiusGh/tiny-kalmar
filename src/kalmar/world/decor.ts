import { Color } from 'three'
import { createSeededRandom } from '../../world/seededRandom'
import { pointFromFrame, type OrientedFrame } from '../buildings/orientedFrame'
import { lathe, prism, surfacePoint } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import { pick } from '../meshParts'
import { box, localSpace } from './propShapes'
import { BLOSSOM_COLOR, LEAF_COLORS, treeGeometriesAtDirection } from '../ground/trees'
import { LAND_TOP_RADIUS } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import { surfaceDirection } from '../surfaceMapping'
import type { PocketParts } from './pocketKit'

export const LAWN_LIFT = 0.03
export const SAND_LIFT = 0.04
export const PLAZA_LIFT = 0.055

const PAD_MAXIMUM_CELL = 1.6
const DISC_RING_STEP = 1.1
const DISC_SEGMENTS = 18
const TREE_GROUND_LIFT = 0.04
const GRASS_LIFT = 0.02
const BENCH_SEAT_COLOR = new Color('#8a5a44')
const BENCH_FRAME_COLOR = new Color('#3f4a52')
const LAMP_POLE_COLOR = new Color('#3f4a52')
const LAMP_BASE_COLOR = new Color('#8a929a')
const LAMP_GLASS_COLOR = new Color('#ffe9a8')
const HEDGE_COLOR = new Color('#4f9b55')
const SOIL_COLOR = new Color('#8a6a4c')
const FLOWER_COLORS = ['#f06a8b', '#f5c542', '#ffffff', '#b58be0', '#ff9d4d']

export function frameAt(centre: UnitPoint, halfLength: number, halfWidth: number, headingDegrees = 0): OrientedFrame {
  const heading = (headingDegrees * Math.PI) / 180
  const alongAxis: UnitPoint = [Math.cos(heading), Math.sin(heading)]
  return { centre, alongAxis, acrossAxis: [-alongAxis[1], alongAxis[0]], halfLength, halfWidth }
}

export function addPad(soup: TriangleSoup, frame: OrientedFrame, lift: number, color: Color) {
  const columns = Math.max(1, Math.ceil((frame.halfLength * 2) / PAD_MAXIMUM_CELL))
  const rows = Math.max(1, Math.ceil((frame.halfWidth * 2) / PAD_MAXIMUM_CELL))
  const cornerAt = (column: number, row: number) =>
    surfacePoint(pointFromFrame(frame, -frame.halfLength + (column / columns) * frame.halfLength * 2, -frame.halfWidth + (row / rows) * frame.halfWidth * 2), lift)
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const [southWest, southEast, northEast, northWest] = [cornerAt(column, row), cornerAt(column + 1, row), cornerAt(column + 1, row + 1), cornerAt(column, row + 1)]
      soup.addOutwardTriangle(southWest, southEast, northEast, color)
      soup.addOutwardTriangle(southWest, northEast, northWest, color)
    }
  }
}

export function addDiscPad(soup: TriangleSoup, centre: UnitPoint, radius: number, lift: number, color: Color) {
  const ringCount = Math.max(1, Math.ceil(radius / DISC_RING_STEP))
  const pointAt = (ring: number, segment: number) => {
    const angle = (segment / DISC_SEGMENTS) * Math.PI * 2
    const ringRadius = (ring / ringCount) * radius
    return surfacePoint([centre[0] + Math.cos(angle) * ringRadius, centre[1] + Math.sin(angle) * ringRadius], lift)
  }
  const middle = surfacePoint(centre, lift)
  for (let segment = 0; segment < DISC_SEGMENTS; segment++) {
    soup.addOutwardTriangle(middle, pointAt(1, segment), pointAt(1, segment + 1), color)
    for (let ring = 1; ring < ringCount; ring++) {
      const [innerStart, innerEnd, outerStart, outerEnd] = [pointAt(ring, segment), pointAt(ring, segment + 1), pointAt(ring + 1, segment), pointAt(ring + 1, segment + 1)]
      soup.addOutwardTriangle(innerStart, outerStart, outerEnd, color)
      soup.addOutwardTriangle(innerStart, outerEnd, innerEnd, color)
    }
  }
}

export function addTree(parts: PocketParts, point: UnitPoint, seed: number, crownColor = pick(LEAF_COLORS, seed)) {
  parts.trees.push(treeGeometriesAtDirection(surfaceDirection(point), seed, LAND_TOP_RADIUS + TREE_GROUND_LIFT, crownColor))
}

export function addBlossomTree(parts: PocketParts, point: UnitPoint, seed: number) {
  addTree(parts, point, seed, BLOSSOM_COLOR)
}

export function addTrees(parts: PocketParts, points: UnitPoint[], seedOffset: number) {
  points.forEach((point, index) => addTree(parts, point, seedOffset + index * 7))
}

export function addMeadowGrass(parts: PocketParts, frame: OrientedFrame, bladeCount: number, seed: number) {
  const random = createSeededRandom(seed)
  for (let blade = 0; blade < bladeCount; blade++) {
    const point = pointFromFrame(frame, random.range(-frame.halfLength, frame.halfLength), random.range(-frame.halfWidth, frame.halfWidth))
    const up = surfaceDirection(point)
    parts.grassRoots.push({ position: up.clone().multiplyScalar(LAND_TOP_RADIUS + GRASS_LIFT + LAWN_LIFT), up })
  }
}

export function addBench(structure: TriangleSoup, centre: UnitPoint, headingDegrees = 0) {
  const space = localSpace(centre, headingDegrees)
  for (const across of [-0.03, 0.07]) box(structure, space, { along: 0, across, halfLength: 0.34, halfWidth: 0.045, bottom: 0.2, top: 0.25 }, BENCH_SEAT_COLOR)
  for (const bottom of [0.32, 0.42]) box(structure, space, { along: 0, across: -0.12, halfLength: 0.34, halfWidth: 0.02, bottom, top: bottom + 0.07 }, BENCH_SEAT_COLOR)
  for (const side of [-1, 1]) {
    box(structure, space, { along: side * 0.28, across: -0.02, halfLength: 0.03, halfWidth: 0.1, bottom: 0, top: 0.2 }, BENCH_FRAME_COLOR)
    box(structure, space, { along: side * 0.28, across: -0.12, halfLength: 0.03, halfWidth: 0.02, bottom: 0.2, top: 0.5 }, BENCH_FRAME_COLOR)
    box(structure, space, { along: side * 0.31, across: 0.02, halfLength: 0.025, halfWidth: 0.1, bottom: 0.25, top: 0.3 }, BENCH_SEAT_COLOR)
    box(structure, space, { along: side * 0.31, across: -0.02, halfLength: 0.02, halfWidth: 0.02, bottom: 0.2, top: 0.25 }, BENCH_FRAME_COLOR)
  }
}

export function addLampPost(structure: TriangleSoup, point: UnitPoint) {
  lathe(structure, point, [{ radius: 0.13, height: 0 }, { radius: 0.09, height: 0.18 }, { radius: 0.05, height: 0.3 }, { radius: 0.04, height: 1.5 }], 6, LAMP_POLE_COLOR)
  lathe(structure, point, [{ radius: 0.15, height: 0.3 }, { radius: 0.15, height: 0.36 }, { radius: 0.06, height: 0.4 }], 6, LAMP_BASE_COLOR)
  lathe(structure, point, [{ radius: 0.07, height: 1.1 }, { radius: 0.07, height: 1.16 }], 6, LAMP_BASE_COLOR)
  lathe(structure, point, [{ radius: 0.14, height: 1.5 }, { radius: 0.2, height: 1.56 }, { radius: 0.2, height: 1.62 }], 6, LAMP_POLE_COLOR)
  lathe(structure, point, [{ radius: 0.15, height: 1.62 }, { radius: 0.17, height: 1.78 }, { radius: 0.13, height: 1.88 }], 6, LAMP_GLASS_COLOR)
  lathe(structure, point, [{ radius: 0.21, height: 1.88 }, { radius: 0.1, height: 2.02 }, { radius: 0, height: 2.1 }], 6, LAMP_POLE_COLOR)
}

export function addHedge(structure: TriangleSoup, frame: OrientedFrame, height = 0.55) {
  prism(structure, frame, -0.05, height, HEDGE_COLOR, HEDGE_COLOR)
}

export function addFlowerBed(parts: PocketParts, frame: OrientedFrame, seed: number) {
  const random = createSeededRandom(seed)
  addPad(parts.details, frame, SAND_LIFT, SOIL_COLOR)
  const columns = Math.max(1, Math.floor(frame.halfLength / 0.25))
  const rows = Math.max(1, Math.floor(frame.halfWidth / 0.25))
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const along = -frame.halfLength + ((column + 0.5) / columns) * frame.halfLength * 2
      const across = -frame.halfWidth + ((row + 0.5) / rows) * frame.halfWidth * 2
      const blossom = frameAt(pointFromFrame(frame, along, across), 0.07, 0.07)
      prism(parts.details, blossom, SAND_LIFT, SAND_LIFT + 0.2 + random.range(0, 0.1), new Color(random.pick(FLOWER_COLORS)), new Color(random.pick(FLOWER_COLORS)))
    }
  }
}
