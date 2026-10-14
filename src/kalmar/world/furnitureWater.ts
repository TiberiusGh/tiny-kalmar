import { asEntity } from './sceneEntities'
import { Color } from 'three'
import { flatCap } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { beam, box, flatRing, loft, localSpace, post, scaledOutline, SEA_LEVEL_HEIGHT, segmentSpace } from './propShapes'
import { frameAt } from './decor'
import { recordSolid } from './solidFootprints'

const TRIM_WHITE = new Color('#f7f4ea')
const BOAT_INSIDE = new Color('#d9b88a')
const FLOOR_ABOVE_WATERLINE = 0.02
const BOAT_BENCH = new Color('#a37650')
const OAR_WOOD = new Color('#c9a56a')
const DECK_WOOD = new Color('#9a7a58')
const PLANK_WOOD = new Color('#b08d66')
const JETTY_POST = new Color('#5b4533')
export const BOAT_BENCH_FRACTIONS = [-0.12, 0.2]
export const HULL_DEPTH = 0.22
export const HULL_FREEBOARD = 0.3
const RIM_WIDTH = 0.06
const JETTY_TOP = 0.05
const JETTY_POST_SPACING = 1.2
const PLANK_SPACING = 0.5

function boatOutline(length: number, width: number): [number, number][] {
  const [halfLength, halfWidth] = [length / 2, width / 2]
  return [[halfLength, 0], [halfLength * 0.5, halfWidth], [-halfLength * 0.5, halfWidth], [-halfLength * 0.92, halfWidth * 0.6], [-halfLength * 0.92, -halfWidth * 0.6], [-halfLength * 0.5, -halfWidth], [halfLength * 0.5, -halfWidth]]
}

function insetScale(length: number, width: number) {
  return { along: (length - RIM_WIDTH * 2) / length, across: (width - RIM_WIDTH * 2) / width }
}

export function addBoatOnLand(structure: TriangleSoup, point: UnitPoint, headingDegrees: number, length: number, hullColor: Color) {
  asEntity('boatOnLand', () => {
    recordSolid('boatOnLand', frameAt(point, length / 2, length / 5.2, headingDegrees))
    addBoat(structure, point, headingDegrees, length, hullColor, HULL_DEPTH)
  })
}

export function addBoat(structure: TriangleSoup, point: UnitPoint, headingDegrees: number, length: number, hullColor: Color, waterlineHeight = SEA_LEVEL_HEIGHT) {
  if (waterlineHeight === SEA_LEVEL_HEIGHT) recordSolid('boat', frameAt(point, length / 2, length / 5.2, headingDegrees))
  addBoatHull(structure, point, headingDegrees, length, hullColor, waterlineHeight)
  const space = localSpace(point, headingDegrees)
  const width = length / 2.6
  const top = waterlineHeight + HULL_FREEBOARD
  for (const side of [-1, 1]) beam(structure, space.position(-length * 0.1, side * (width / 2 + 0.28), top + 0.02), space.position(-length * 0.1 + 0.05, side * (width / 2 - 0.1), top - 0.02), 0.015, OAR_WOOD)
}

export function addBoatHull(structure: TriangleSoup, point: UnitPoint, headingDegrees: number, length: number, hullColor: Color, waterlineHeight = SEA_LEVEL_HEIGHT) {
  const space = localSpace(point, headingDegrees)
  const width = length / 2.6
  const outer = boatOutline(length, width)
  const inset = insetScale(length, width)
  const inner = scaledOutline(outer, inset.along, inset.across)
  const keel = scaledOutline(outer, 0.7, 0.45)
  const [bottom, top] = [waterlineHeight - HULL_DEPTH, waterlineHeight + HULL_FREEBOARD]
  const floor = waterlineHeight + FLOOR_ABOVE_WATERLINE
  loft(structure, space, { outline: keel, height: bottom }, { outline: outer, height: top - 0.05 }, hullColor)
  loft(structure, space, { outline: outer, height: top - 0.05 }, { outline: outer, height: top }, TRIM_WHITE)
  loft(structure, space, { outline: inner, height: top }, { outline: scaledOutline(keel, inset.along, inset.across), height: floor }, BOAT_INSIDE, true)
  flatRing(structure, space, outer, inner, top, TRIM_WHITE)
  const floorOutline = scaledOutline(keel, inset.along, inset.across)
  flatCap(structure, floorOutline.map(([along, across]) => space.point(along, across)), floor, BOAT_INSIDE)
  flatCap(structure, keel.map(([along, across]) => space.point(along, across)), bottom, hullColor, true)
  for (const alongFraction of BOAT_BENCH_FRACTIONS) {
    box(structure, space, { along: length * alongFraction, across: 0, halfLength: 0.07, halfWidth: width / 2 - 0.05, bottom: top - 0.14, top: top - 0.09 }, BOAT_BENCH)
  }
}

function addPlanks(structure: TriangleSoup, space: ReturnType<typeof localSpace>, length: number, halfWidth: number) {
  const plankCount = Math.floor(length / PLANK_SPACING)
  for (let plank = 0; plank < plankCount; plank++) {
    const along = (plank + 0.5) * (length / plankCount)
    box(structure, space, { along, across: 0, halfLength: 0.1, halfWidth: halfWidth - 0.02, bottom: JETTY_TOP, top: JETTY_TOP + 0.012 }, PLANK_WOOD)
  }
}

export function addJetty(structure: TriangleSoup, start: UnitPoint, end: UnitPoint, halfWidth: number) {
  const { length, space } = segmentSpace(start, end)
  box(structure, space, { along: length / 2, across: 0, halfLength: length / 2, halfWidth, bottom: JETTY_TOP - 0.1, top: JETTY_TOP }, DECK_WOOD)
  addPlanks(structure, space, length, halfWidth)
  const postCount = Math.max(1, Math.round(length / JETTY_POST_SPACING))
  for (let step = 0; step <= postCount; step++) {
    for (const side of [-1, 1]) post(structure, space.point((step / postCount) * length, side * (halfWidth - 0.04)), 0.05, SEA_LEVEL_HEIGHT - 0.5, JETTY_TOP + 0.2, JETTY_POST)
  }
}
