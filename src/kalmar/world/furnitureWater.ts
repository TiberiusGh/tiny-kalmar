import { asEntity } from './sceneEntities'
import { Color } from 'three'
import { flatCap, lathe } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { box, flatRing, loft, localSpace, rod, rodPath, scaledOutline, SEA_LEVEL_HEIGHT, seedFromPoint, segmentSpace, type LocalSpace } from './propShapes'
import { frameAt } from './decor'
import { recordSolid } from './solidFootprints'
import { addPropModel, propHalfExtents, type PropModelName } from './propModels'

const TRIM_WHITE = new Color('#f7f4ea')
const BOAT_INSIDE = new Color('#d9b88a')
const FLOOR_ABOVE_WATERLINE = 0.02
const BOAT_BENCH = new Color('#a37650')
const DECK_WOOD = new Color('#9a7a58')
const PLANK_WOODS = [new Color('#b08d66'), new Color('#a5835e'), new Color('#bb9870')]
const BOAT_RIB = new Color('#b8936a')
const JETTY_POST = new Color('#5b4533')
export const BOAT_BENCH_FRACTIONS = [-0.12, 0.2]
export const HULL_DEPTH = 0.22
export const HULL_FREEBOARD = 0.3
const RIM_WIDTH = 0.06
const SUBMERGED_HEIGHT_FRACTION = 0.12
const BOAT_MODELS: PropModelName[] = ['boatDinghy', 'boatWooden', 'boatRowing']
const JETTY_TOP = 0.05
const JETTY_POST_SPACING = 1.2
const PLANK_SPACING = 0.2
const PLANK_GAP = 0.012
const STRAKE_FRACTIONS = [0.42, 0.72]
const STRAKE_HALF_HEIGHT = 0.045
const RIB_FRACTIONS = [-0.3, -0.04, 0.3]

function boatOutline(length: number, width: number): [number, number][] {
  const [halfLength, halfWidth] = [length / 2, width / 2]
  return [
    [halfLength, 0],
    [halfLength * 0.5, halfWidth],
    [-halfLength * 0.5, halfWidth],
    [-halfLength * 0.92, halfWidth * 0.6],
    [-halfLength * 0.92, -halfWidth * 0.6],
    [-halfLength * 0.5, -halfWidth],
    [halfLength * 0.5, -halfWidth],
  ]
}

function insetScale(length: number, width: number) {
  return { along: (length - RIM_WIDTH * 2) / length, across: (width - RIM_WIDTH * 2) / width }
}

function boatModelAt(point: UnitPoint): PropModelName {
  return BOAT_MODELS[seedFromPoint(point) % BOAT_MODELS.length]
}

function boatPlacement(point: UnitPoint, length: number) {
  const model = boatModelAt(point)
  return { model, scale: length / (2 * propHalfExtents(model, 1).halfLength) }
}

function addBoatModel(
  structure: TriangleSoup,
  point: UnitPoint,
  headingDegrees: number,
  kind: 'boat' | 'boatOnLand',
  baseHeight: number,
  placement: ReturnType<typeof boatPlacement>,
) {
  asEntity(kind, () => {
    const { halfLength, halfWidth } = propHalfExtents(placement.model, placement.scale)
    recordSolid(kind, frameAt(point, halfLength, halfWidth, headingDegrees))
    addPropModel(structure, localSpace(point, headingDegrees, baseHeight), placement.model, placement.scale)
  })
}

export function addBoatOnLand(structure: TriangleSoup, point: UnitPoint, headingDegrees: number, length: number) {
  addBoatModel(structure, point, headingDegrees, 'boatOnLand', 0, boatPlacement(point, length))
}

export function addBoat(structure: TriangleSoup, point: UnitPoint, headingDegrees: number, length: number) {
  const placement = boatPlacement(point, length)
  addBoatModel(structure, point, headingDegrees, 'boat', SEA_LEVEL_HEIGHT - SUBMERGED_HEIGHT_FRACTION * placement.scale, placement)
}

export function addBoatHull(
  structure: TriangleSoup,
  point: UnitPoint,
  headingDegrees: number,
  length: number,
  hullColor: Color,
  waterlineHeight = SEA_LEVEL_HEIGHT,
) {
  const space = localSpace(point, headingDegrees)
  const width = length / 2.6
  const outer = boatOutline(length, width)
  const inset = insetScale(length, width)
  const inner = scaledOutline(outer, inset.along, inset.across)
  const keel = scaledOutline(outer, 0.7, 0.45)
  const [bottom, top] = [waterlineHeight - HULL_DEPTH, waterlineHeight + HULL_FREEBOARD]
  const floor = waterlineHeight + FLOOR_ABOVE_WATERLINE
  addPlankedHull(structure, space, outer, keel, bottom, top, hullColor)
  loft(structure, space, { outline: outer, height: top - 0.05 }, { outline: outer, height: top }, TRIM_WHITE)
  loft(structure, space, { outline: inner, height: top }, { outline: scaledOutline(keel, inset.along, inset.across), height: floor }, BOAT_INSIDE, true)
  flatRing(structure, space, outer, inner, top, TRIM_WHITE)
  const floorOutline = scaledOutline(keel, inset.along, inset.across)
  flatCap(
    structure,
    floorOutline.map(([along, across]) => space.point(along, across)),
    floor,
    BOAT_INSIDE,
  )
  flatCap(
    structure,
    keel.map(([along, across]) => space.point(along, across)),
    bottom,
    hullColor,
    true,
  )
  addRibs(structure, space, length, width, floor, top)
  addStem(structure, space, length, bottom, top)
  for (const alongFraction of BOAT_BENCH_FRACTIONS) {
    box(
      structure,
      space,
      { along: length * alongFraction, across: 0, halfLength: 0.07, halfWidth: width / 2 - 0.05, bottom: top - 0.14, top: top - 0.09 },
      BOAT_BENCH,
    )
  }
}

function lerpOutline(from: [number, number][], to: [number, number][], fraction: number): [number, number][] {
  return from.map(([along, across], index) => [along + (to[index][0] - along) * fraction, across + (to[index][1] - across) * fraction])
}

function hullBandStops() {
  return [0, ...STRAKE_FRACTIONS.flatMap((fraction) => [fraction - STRAKE_HALF_HEIGHT, fraction + STRAKE_HALF_HEIGHT]), 1]
}

function addPlankedHull(
  structure: TriangleSoup,
  space: LocalSpace,
  outer: [number, number][],
  keel: [number, number][],
  bottom: number,
  top: number,
  hullColor: Color,
) {
  const strakeColor = hullColor.clone().lerp(TRIM_WHITE, 0.18)
  const rimHeight = top - 0.05
  const level = (fraction: number) => ({ outline: lerpOutline(keel, outer, fraction), height: bottom + (rimHeight - bottom) * fraction })
  const stops = hullBandStops()
  for (let band = 0; band < stops.length - 1; band++) {
    loft(structure, space, level(stops[band]), level(stops[band + 1]), band % 2 === 1 ? strakeColor : hullColor)
  }
}

function addRibs(structure: TriangleSoup, space: LocalSpace, length: number, width: number, floor: number, top: number) {
  for (const alongFraction of RIB_FRACTIONS) {
    const along = length * alongFraction
    const halfSpan = (width / 2 - RIM_WIDTH) * (1 - Math.abs(alongFraction) * 0.9)
    for (const side of [-1, 1]) {
      rod(
        structure,
        space.position(along, side * halfSpan * 0.6, floor + 0.01),
        space.position(along, side * (halfSpan - 0.02), top + 0.01),
        0.012,
        BOAT_RIB,
        3,
      )
    }
  }
}

function addStem(structure: TriangleSoup, space: LocalSpace, length: number, bottom: number, top: number) {
  rodPath(
    structure,
    [space.position(length * 0.36, 0, bottom + 0.02), space.position(length * 0.48, 0, top - 0.08), space.position(length * 0.505, 0, top + 0.04)],
    0.022,
    TRIM_WHITE,
    4,
  )
}

function addPlanks(structure: TriangleSoup, space: LocalSpace, length: number, halfWidth: number) {
  const plankCount = Math.max(1, Math.round(length / PLANK_SPACING))
  const plankStep = length / plankCount
  for (let plank = 0; plank < plankCount; plank++) {
    const along = (plank + 0.5) * plankStep
    const color = PLANK_WOODS[plank % PLANK_WOODS.length]
    box(
      structure,
      space,
      { along, across: 0, halfLength: plankStep / 2 - PLANK_GAP, halfWidth: halfWidth - 0.01, bottom: JETTY_TOP, top: JETTY_TOP + 0.014 },
      color,
    )
  }
}

function addJettyEdges(structure: TriangleSoup, space: LocalSpace, length: number, halfWidth: number) {
  for (const side of [-1, 1])
    box(
      structure,
      space,
      { along: length / 2, across: side * (halfWidth - 0.03), halfLength: length / 2, halfWidth: 0.03, bottom: JETTY_TOP - 0.14, top: JETTY_TOP + 0.01 },
      JETTY_POST,
    )
}

export function addJetty(structure: TriangleSoup, start: UnitPoint, end: UnitPoint, halfWidth: number) {
  asEntity('jetty', () => {
    const { length, space } = segmentSpace(start, end)
    box(structure, space, { along: length / 2, across: 0, halfLength: length / 2, halfWidth, bottom: JETTY_TOP - 0.1, top: JETTY_TOP }, DECK_WOOD)
    addPlanks(structure, space, length, halfWidth)
    const postCount = Math.max(1, Math.round(length / JETTY_POST_SPACING))
    for (let step = 0; step <= postCount; step++) {
      for (const side of [-1, 1]) {
        const postPoint = space.point((step / postCount) * length, side * (halfWidth - 0.04))
        lathe(
          structure,
          postPoint,
          [
            { radius: 0.05, height: SEA_LEVEL_HEIGHT - 0.5 },
            { radius: 0.05, height: JETTY_TOP + 0.17 },
            { radius: 0.035, height: JETTY_TOP + 0.2 },
          ],
          6,
          JETTY_POST,
        )
      }
    }
    addJettyEdges(structure, space, length, halfWidth)
  })
}
