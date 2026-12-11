import { asEntity } from './sceneEntities'
import { Color } from 'three'
import { createSeededRandom } from '../../world/seededRandom'
import { pointFromFrame, type OrientedFrame } from '../buildings/orientedFrame'
import { lathe, prism, surfacePoint } from '../buildings/primitives'
import { TriangleSoup } from '../buildings/triangleSoup'
import { pick, stableRandom } from '../meshParts'
import { addFlower } from './flowers'
import { registerBenchSeat } from './benchSeats'
import { box, localSpace, rod, seedFromPoint, type LocalSpace } from './propShapes'
import { BLOSSOM_COLOR, LEAF_COLORS, bushGeometriesAtDirection, treeGeometriesAtDirection } from '../ground/trees'
import { LAND_TOP_RADIUS } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import { surfaceDirection } from '../surfaceMapping'
import type { PocketParts } from './pocketKit'
import { recordSolid } from './solidFootprints'
import { recordPavedArea } from './pavedAreas'
import { addPropModel, propHalfExtents, propSeatHeight, type PropModelName } from './propModels'

export const LAWN_LIFT = 0.03
export const SAND_LIFT = 0.04
export const PLAZA_LIFT = 0.055

const PAD_MAXIMUM_CELL = 1.6
const DISC_RING_STEP = 1.1
const DISC_SEGMENTS = 18
const TREE_GROUND_LIFT = 0.04
const GRASS_LIFT = 0.02
export const BENCH_SEAT_HEIGHT = 0.245
const BENCH_MODELS: PropModelName[] = ['benchClassic', 'benchCastIron', 'benchLog']
const PICNIC_TABLE_MODELS: PropModelName[] = ['picnicTable', 'picnicTableWeathered']
const PICNIC_TABLE_HEIGHT = 0.47
const LAMP_POLE_COLOR = new Color('#2f3a40')
const LANTERN_SIDES = 6
const LAMP_BASE_COLOR = new Color('#8a929a')
const LAMP_GLASS_COLOR = new Color('#ffe9a8')
const HEDGE_COLORS = [new Color('#4f9b55'), new Color('#5aa85c'), new Color('#468f50')]
const HEDGE_SEGMENT_LENGTH = 0.42
const HEDGE_MINIMUM_BLOB_RADIUS = 0.3
const HEDGE_HEIGHT_VARIATION = 0.14
const FLOWER_SPACING = 0.22
const FLOWER_BED_VOLUME_HEIGHT = 0.3
const FLOWER_JITTER = 0.05
const SOIL_COLOR = new Color('#8a6a4c')
const EDGING_COLOR = new Color('#b5ada0')
const EDGING_HALF_WIDTH = 0.035
const EDGING_HEIGHT = 0.12

export function frameAt(centre: UnitPoint, halfLength: number, halfWidth: number, headingDegrees = 0): OrientedFrame {
  const heading = (headingDegrees * Math.PI) / 180
  const alongAxis: UnitPoint = [Math.cos(heading), Math.sin(heading)]
  return { centre, alongAxis, acrossAxis: [-alongAxis[1], alongAxis[0]], halfLength, halfWidth }
}

export function addPad(soup: TriangleSoup, frame: OrientedFrame, lift: number, color: Color) {
  if (lift >= PLAZA_LIFT) recordPavedArea({ shape: 'frame', frame })
  const columns = Math.max(1, Math.ceil((frame.halfLength * 2) / PAD_MAXIMUM_CELL))
  const rows = Math.max(1, Math.ceil((frame.halfWidth * 2) / PAD_MAXIMUM_CELL))
  const cornerAt = (column: number, row: number) =>
    surfacePoint(
      pointFromFrame(frame, -frame.halfLength + (column / columns) * frame.halfLength * 2, -frame.halfWidth + (row / rows) * frame.halfWidth * 2),
      lift,
    )
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const [southWest, southEast, northEast, northWest] = [
        cornerAt(column, row),
        cornerAt(column + 1, row),
        cornerAt(column + 1, row + 1),
        cornerAt(column, row + 1),
      ]
      soup.addOutwardTriangle(southWest, southEast, northEast, color)
      soup.addOutwardTriangle(southWest, northEast, northWest, color)
    }
  }
}

export function addDiscPad(soup: TriangleSoup, centre: UnitPoint, radius: number, lift: number, color: Color) {
  if (lift >= PLAZA_LIFT) recordPavedArea({ shape: 'disc', centre, radius })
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
      const [innerStart, innerEnd, outerStart, outerEnd] = [
        pointAt(ring, segment),
        pointAt(ring, segment + 1),
        pointAt(ring + 1, segment),
        pointAt(ring + 1, segment + 1),
      ]
      soup.addOutwardTriangle(innerStart, outerStart, outerEnd, color)
      soup.addOutwardTriangle(innerStart, outerEnd, innerEnd, color)
    }
  }
}

export function addTree(parts: PocketParts, point: UnitPoint, seed: number, crownColor = pick(LEAF_COLORS, seed)) {
  recordSolid('tree', frameAt(point, 0.15, 0.15))
  parts.trees.push(treeGeometriesAtDirection(surfaceDirection(point), seed, LAND_TOP_RADIUS + TREE_GROUND_LIFT, crownColor))
}

export function addBush(parts: PocketParts, point: UnitPoint, seed: number) {
  recordSolid('bush', frameAt(point, 0.25, 0.25))
  parts.trees.push(bushGeometriesAtDirection(surfaceDirection(point), seed, LAND_TOP_RADIUS + TREE_GROUND_LIFT))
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

export function addPicnicTable(structure: TriangleSoup, centre: UnitPoint, headingDegrees = 0) {
  asEntity('picnicTable', () => {
    const model = PICNIC_TABLE_MODELS[seedFromPoint(centre) % PICNIC_TABLE_MODELS.length]
    const { halfLength, halfWidth } = propHalfExtents(model, PICNIC_TABLE_HEIGHT)
    recordSolid('picnicTable', frameAt(centre, halfLength, halfWidth, headingDegrees))
    addPropModel(structure, localSpace(centre, headingDegrees), model, PICNIC_TABLE_HEIGHT)
  })
}

function benchModelAt(centre: UnitPoint): PropModelName {
  return BENCH_MODELS[seedFromPoint(centre) % BENCH_MODELS.length]
}

export function addBench(structure: TriangleSoup, centre: UnitPoint, headingDegrees = 0) {
  asEntity('bench', () => {
    const model = benchModelAt(centre)
    const scale = BENCH_SEAT_HEIGHT / propSeatHeight(model)
    const { halfLength, halfWidth } = propHalfExtents(model, scale)
    recordSolid('bench', frameAt(centre, halfLength, halfWidth, headingDegrees))
    const space = localSpace(centre, headingDegrees)
    addPropModel(structure, space, model, scale)
    registerBenchSeat(structure, {
      position: space.position(0, 0.02, 0),
      facing: space
        .position(0, 1, 0)
        .sub(space.position(0, 0, 0))
        .normalize(),
      seatHeight: BENCH_SEAT_HEIGHT,
    })
  })
}

function addLanternFrame(structure: TriangleSoup, space: LocalSpace) {
  for (let corner = 0; corner < LANTERN_SIDES; corner++) {
    const angle = (corner / LANTERN_SIDES) * Math.PI * 2
    const cornerAt = (radius: number, height: number) => space.position(Math.cos(angle) * radius, Math.sin(angle) * radius, height)
    rod(structure, cornerAt(0.115, 1.62), cornerAt(0.165, 1.85), 0.009, LAMP_POLE_COLOR, 3)
    rod(structure, space.position(0, 0, 1.4), cornerAt(0.1, 1.56), 0.008, LAMP_POLE_COLOR, 3)
  }
}

function addLampCrossbar(structure: TriangleSoup, point: UnitPoint, space: LocalSpace) {
  rod(structure, space.position(-0.15, 0, 1.43), space.position(0.15, 0, 1.43), 0.014, LAMP_POLE_COLOR, 4)
  for (const along of [-0.16, 0.16])
    lathe(
      structure,
      space.point(along, 0),
      [
        { radius: 0.012, height: 1.405 },
        { radius: 0.026, height: 1.43 },
        { radius: 0.012, height: 1.455 },
        { radius: 0, height: 1.465 },
      ],
      5,
      LAMP_BASE_COLOR,
    )
  lathe(
    structure,
    point,
    [
      { radius: 0.04, height: 1.38 },
      { radius: 0.055, height: 1.4 },
      { radius: 0.055, height: 1.46 },
      { radius: 0.04, height: 1.48 },
    ],
    8,
    LAMP_POLE_COLOR,
  )
}

export function addLampPost(structure: TriangleSoup, point: UnitPoint) {
  asEntity('lampPost', () => {
    recordSolid('lampPost', frameAt(point, 0.15, 0.15))
    const space = localSpace(point, 0)
    lathe(
      structure,
      point,
      [
        { radius: 0.13, height: 0 },
        { radius: 0.13, height: 0.05 },
        { radius: 0.1, height: 0.09 },
        { radius: 0.1, height: 0.24 },
        { radius: 0.115, height: 0.27 },
        { radius: 0.07, height: 0.33 },
        { radius: 0.045, height: 0.4 },
      ],
      8,
      LAMP_POLE_COLOR,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.105, height: 0.12 },
        { radius: 0.105, height: 0.15 },
      ],
      8,
      LAMP_BASE_COLOR,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.042, height: 0.4 },
        { radius: 0.032, height: 1.38 },
      ],
      8,
      LAMP_POLE_COLOR,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.032, height: 0.86 },
        { radius: 0.05, height: 0.9 },
        { radius: 0.05, height: 0.94 },
        { radius: 0.032, height: 0.98 },
      ],
      8,
      LAMP_BASE_COLOR,
    )
    addLampCrossbar(structure, point, space)
    lathe(
      structure,
      point,
      [
        { radius: 0.04, height: 1.48 },
        { radius: 0.07, height: 1.54 },
        { radius: 0.125, height: 1.59 },
        { radius: 0.125, height: 1.62 },
        { radius: 0.11, height: 1.62 },
      ],
      LANTERN_SIDES,
      LAMP_POLE_COLOR,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.11, height: 1.62 },
        { radius: 0.16, height: 1.85 },
      ],
      LANTERN_SIDES,
      LAMP_GLASS_COLOR,
    )
    addLanternFrame(structure, space)
    lathe(
      structure,
      point,
      [
        { radius: 0.16, height: 1.85 },
        { radius: 0.205, height: 1.87 },
        { radius: 0.205, height: 1.9 },
        { radius: 0.12, height: 1.98 },
        { radius: 0.06, height: 2.02 },
        { radius: 0, height: 2.02 },
      ],
      LANTERN_SIDES,
      LAMP_POLE_COLOR,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.025, height: 2.02 },
        { radius: 0.035, height: 2.05 },
        { radius: 0.02, height: 2.08 },
        { radius: 0, height: 2.15 },
      ],
      5,
      LAMP_POLE_COLOR,
    )
  })
}

function hedgeSegmentFrame(frame: OrientedFrame, segmentCount: number, segment: number): OrientedFrame {
  const segmentHalfLength = frame.halfLength / segmentCount
  const along = -frame.halfLength + (segment + 0.5) * segmentHalfLength * 2
  return { ...frame, centre: pointFromFrame(frame, along, 0), halfLength: segmentHalfLength }
}

function lengthwiseFrame(frame: OrientedFrame): OrientedFrame {
  if (frame.halfLength >= frame.halfWidth) return frame
  return {
    centre: frame.centre,
    alongAxis: frame.acrossAxis,
    acrossAxis: [-frame.acrossAxis[1], frame.acrossAxis[0]],
    halfLength: frame.halfWidth,
    halfWidth: frame.halfLength,
  }
}

function shrubProfile(radius: number, height: number) {
  return [
    { radius: radius * 0.55, height: -0.05 },
    { radius, height: height * 0.35 },
    { radius: radius * 0.88, height: height * 0.72 },
    { radius: radius * 0.45, height: height * 0.95 },
    { radius: 0, height },
  ]
}

export function addHedge(structure: TriangleSoup, frame: OrientedFrame, height = 0.55) {
  asEntity('hedge', () => {
    const hedge = lengthwiseFrame(frame)
    const blobRadius = Math.max(hedge.halfWidth + 0.08, HEDGE_MINIMUM_BLOB_RADIUS)
    const segmentCount = Math.max(1, Math.round((hedge.halfLength * 2) / HEDGE_SEGMENT_LENGTH))
    for (let segment = 0; segment < segmentCount; segment++) {
      const roll = stableRandom(segment * 7.3 + hedge.centre[0] * 13.1 + hedge.centre[1] * 5.7)
      const blobHeight = height * (1 - HEDGE_HEIGHT_VARIATION * roll)
      const centre = hedgeSegmentFrame(hedge, segmentCount, segment).centre
      lathe(structure, centre, shrubProfile(blobRadius, blobHeight), 7, HEDGE_COLORS[segment % HEDGE_COLORS.length], roll * Math.PI)
    }
  })
}

function registerFlowerBedVolume(frame: OrientedFrame) {
  recordSolid('flowerBed', frame)
  asEntity('flowerBed', () => prism(new TriangleSoup(true), frame, 0, FLOWER_BED_VOLUME_HEIGHT, SOIL_COLOR, SOIL_COLOR))
}

function addFlowerBedEdging(details: TriangleSoup, frame: OrientedFrame) {
  const space = localSpace(frame.centre, (Math.atan2(frame.alongAxis[1], frame.alongAxis[0]) * 180) / Math.PI)
  for (const side of [-1, 1]) {
    box(
      details,
      space,
      {
        along: 0,
        across: side * (frame.halfWidth - EDGING_HALF_WIDTH),
        halfLength: frame.halfLength,
        halfWidth: EDGING_HALF_WIDTH,
        bottom: 0,
        top: EDGING_HEIGHT,
      },
      EDGING_COLOR,
    )
    box(
      details,
      space,
      {
        along: side * (frame.halfLength - EDGING_HALF_WIDTH),
        across: 0,
        halfLength: EDGING_HALF_WIDTH,
        halfWidth: frame.halfWidth - EDGING_HALF_WIDTH * 2,
        bottom: 0,
        top: EDGING_HEIGHT,
      },
      EDGING_COLOR,
    )
  }
}

export function addFlowerBed(parts: PocketParts, frame: OrientedFrame, seed: number) {
  registerFlowerBedVolume(frame)
  const random = createSeededRandom(seed)
  addPad(parts.details, frame, SAND_LIFT, SOIL_COLOR)
  addFlowerBedEdging(parts.details, frame)
  const columns = Math.max(1, Math.floor((frame.halfLength * 2) / FLOWER_SPACING))
  const rows = Math.max(1, Math.floor((frame.halfWidth * 2) / FLOWER_SPACING))
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const along = -frame.halfLength + ((column + 0.5) / columns) * frame.halfLength * 2
      const across = -frame.halfWidth + ((row + 0.5) / rows) * frame.halfWidth * 2
      const jitter = FLOWER_JITTER
      const point = pointFromFrame(frame, along + random.range(-jitter, jitter), across + random.range(-jitter, jitter))
      addFlower(parts.plants, point, SAND_LIFT, Math.floor(random.next() * 1e9))
    }
  }
}
