import { asEntity } from '../world/sceneEntities'
import { Color, ShapeUtils, Vector2 } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { stableRandom } from '../meshParts'
import { addDoor, addWindowRow, slotCount, type WindowDressing } from './facade'
import { addBalcony, addCornice, addDrainpipe, addEaveShadow, addFascia, addGutter, addPlinthBand, addStringCourse } from './houseTrim'
import { orientedFrame, outsetRing, pointFromFrame, pointInFrame, subFrame, withoutNearDuplicates, type OrientedFrame } from './orientedFrame'
import { constantHeight, flatCap, lathe, parapetedRoof, prism, pyramidRoof, surfacePoint, wallBand, type HeightAt } from './primitives'
import { trimColorFor, type BuildingStyle } from './palette'
import type { TriangleSoup } from './triangleSoup'
import { recordSolid } from '../world/solidFootprints'

type RoofShape = 'gable' | 'pyramid' | 'flat'

export interface HouseOptions {
  hasChimney: boolean
  hasDoor: boolean
  roofShape?: RoofShape
  streetFacing?: UnitPoint
  blankSideWalls?: boolean
}

const SINK_DEPTH = 0.3
const PLINTH_HEIGHT = 0.25
const EAVE_OVERHANG = 0.08
const ROOF_LIFT = 0.01
const ROOF_SLOPE = Math.tan((40 * Math.PI) / 180)
const GABLE_MINIMUM_ASPECT = 1.35
const FLAT_MINIMUM_WIDTH = 2.2
const PARAPET_HEIGHT = 0.12
const ROUND_MINIMUM_VERTICES = 12
const ROUND_MAXIMUM_RADIUS_RATIO = 1.25
const NEAR_DUPLICATE_DISTANCE = 0.05
const MINIMUM_FACADE_LENGTH = 0.9
const LONG_SIDE_ALIGNMENT = 0.8
const STREET_FACING_MINIMUM = 0.7
const LEVEL_HEIGHT = 0.45
const GROUND_LEVEL_BASE = 0.5
const HOUSE_WINDOW_ROW = { width: 0.2, height: 0.26, spacing: 0.55 }
const FIRST_WINDOW_HEIGHT = 0.4
const DOOR_WIDTH = 0.28
const DOOR_HEIGHT = 0.5
const DOOR_COLORS = ['#6b4432', '#2f5d62', '#8a3b32', '#3d4f7a']
const CHIMNEY_COLORS = ['#9a5d4a', '#d9cdb5']
const CHIMNEY_HALF_SIZE = 0.07
const CHIMNEY_STYLE_COUNT = 3
const CHIMNEY_POT_COLOR = new Color('#4a4038')
const CHIMNEY_BAND_COLOR = new Color('#efe6d2')
const CORNICE_OUTSET = 0.06
const PYRAMID_CORNICE_OUTSET = 0.05
const STRING_COURSE_GAP = 0.145
const SHUTTER_SHARE = 0.3
const SHUTTER_COLORS = ['#4f7a5a', '#3d4f7a', '#7a3b32', '#2f5d62'].map((hex) => new Color(hex))
const BALCONY_SHARE = 0.25
const RIDGE_HALF_WIDTH = 0.035
const RIDGE_DARKNESS = 0.78
const APARTMENT_WALL_HEIGHT = 1.8
const APRON_WIDTH = 0.75
const APRON_LIFT = 0.05
const APRON_COLOR = new Color('#cdbfa5')
const SECONDARY_WINDOW_SPACING_FACTOR = 1.7
const SIDE_WALL_DOT_LIMIT = 0.5

function isRoundRing(ring: UnitPoint[], frame: OrientedFrame) {
  if (ring.length < ROUND_MINIMUM_VERTICES) return false
  const distances = ring.map((point) => Math.hypot(point[0] - frame.centre[0], point[1] - frame.centre[1]))
  return Math.max(...distances) / Math.min(...distances) < ROUND_MAXIMUM_RADIUS_RATIO
}

function roofShape(ring: UnitPoint[], frame: OrientedFrame): RoofShape {
  if (isRoundRing(ring, frame)) return 'pyramid'
  if (frame.halfWidth * 2 > FLAT_MINIMUM_WIDTH) return 'flat'
  if (frame.halfLength / frame.halfWidth >= GABLE_MINIMUM_ASPECT) return 'gable'
  return 'pyramid'
}

function gableHeightAt(frame: OrientedFrame, eaveHeight: number): HeightAt {
  return (point) => {
    const [, across] = pointInFrame(frame, point)
    return eaveHeight + (frame.halfWidth - Math.abs(across)) * ROOF_SLOPE
  }
}

function acrossAt(frame: OrientedFrame, point: UnitPoint) {
  return pointInFrame(frame, point)[1]
}

function ridgeCrossing(from: UnitPoint, to: UnitPoint, fromAcross: number, toAcross: number): UnitPoint {
  const fraction = fromAcross / (fromAcross - toAcross)
  return [from[0] + (to[0] - from[0]) * fraction, from[1] + (to[1] - from[1]) * fraction]
}

function withRidgeCrossings(ring: UnitPoint[], frame: OrientedFrame) {
  return ring.flatMap((start, index): UnitPoint[] => {
    const end = ring[(index + 1) % ring.length]
    const startAcross = acrossAt(frame, start)
    const endAcross = acrossAt(frame, end)
    if (startAcross * endAcross >= 0) return [start]
    return [start, ridgeCrossing(start, end, startAcross, endAcross)]
  })
}

function clippedToRoofSide(ring: UnitPoint[], frame: OrientedFrame, side: number) {
  const clipped: UnitPoint[] = []
  ring.forEach((current, index) => {
    const previous = ring[(index + ring.length - 1) % ring.length]
    const currentDepth = acrossAt(frame, current) * side
    const previousDepth = acrossAt(frame, previous) * side
    if (currentDepth >= 0 && previousDepth < 0) clipped.push(ridgeCrossing(previous, current, previousDepth, currentDepth))
    if (currentDepth >= 0) clipped.push(current)
    if (currentDepth < 0 && previousDepth >= 0) clipped.push(ridgeCrossing(previous, current, previousDepth, currentDepth))
  })
  return clipped
}

function addGableRoof(soup: TriangleSoup, ring: UnitPoint[], frame: OrientedFrame, style: BuildingStyle) {
  const roofHeightAt = gableHeightAt(frame, style.wallHeight)
  const eaveRing = outsetRing(ring, EAVE_OVERHANG)
  for (const side of [-1, 1]) {
    const slope = clippedToRoofSide(eaveRing, frame, side)
    if (slope.length < 3) continue
    const corners = slope.map((point) => surfacePoint(point, roofHeightAt(point) + ROOF_LIFT))
    const contour = slope.map(([east, north]) => new Vector2(east, north))
    for (const [a, b, c] of ShapeUtils.triangulateShape(contour, [])) soup.addOutwardTriangle(corners[a], corners[b], corners[c], style.roof)
  }
}

function chimneyBase(frame: OrientedFrame, style: BuildingStyle) {
  const alongOffset = (style.seed % 2 === 0 ? 1 : -1) * frame.halfLength * 0.45
  const ridgeHeight = style.wallHeight + frame.halfWidth * ROOF_SLOPE
  return { alongOffset, ridgeHeight }
}

function addBrickChimney(soup: TriangleSoup, frame: OrientedFrame, style: BuildingStyle, brick: Color) {
  const { alongOffset, ridgeHeight } = chimneyBase(frame, style)
  const stack = subFrame(frame, [alongOffset, 0], [CHIMNEY_HALF_SIZE, CHIMNEY_HALF_SIZE])
  const cap = subFrame(frame, [alongOffset, 0], [CHIMNEY_HALF_SIZE * 1.35, CHIMNEY_HALF_SIZE * 1.35])
  prism(soup, stack, ridgeHeight - 0.2, ridgeHeight + 0.28, brick, brick)
  prism(soup, cap, ridgeHeight + 0.28, ridgeHeight + 0.33, brick.clone().multiplyScalar(0.7), brick.clone().multiplyScalar(0.7))
}

function addPottedChimney(soup: TriangleSoup, frame: OrientedFrame, style: BuildingStyle, brick: Color) {
  const { alongOffset, ridgeHeight } = chimneyBase(frame, style)
  const stack = subFrame(frame, [alongOffset, 0], [CHIMNEY_HALF_SIZE * 1.3, CHIMNEY_HALF_SIZE])
  const band = subFrame(frame, [alongOffset, 0], [CHIMNEY_HALF_SIZE * 1.4, CHIMNEY_HALF_SIZE * 1.1])
  prism(soup, stack, ridgeHeight - 0.2, ridgeHeight + 0.2, brick, brick)
  prism(soup, band, ridgeHeight + 0.2, ridgeHeight + 0.26, CHIMNEY_BAND_COLOR, CHIMNEY_BAND_COLOR)
  for (const side of [-1, 1]) {
    const potCentre = pointFromFrame(frame, alongOffset + side * CHIMNEY_HALF_SIZE * 0.6, 0)
    lathe(soup, potCentre, [{ radius: 0.04, height: ridgeHeight + 0.26 }, { radius: 0.04, height: ridgeHeight + 0.38 }, { radius: 0.05, height: ridgeHeight + 0.42 }], 6, CHIMNEY_POT_COLOR)
  }
}

function addTaperedChimney(soup: TriangleSoup, frame: OrientedFrame, style: BuildingStyle, brick: Color) {
  const { alongOffset, ridgeHeight } = chimneyBase(frame, style)
  const lower = subFrame(frame, [alongOffset, 0], [CHIMNEY_HALF_SIZE * 1.3, CHIMNEY_HALF_SIZE * 1.3])
  const upper = subFrame(frame, [alongOffset, 0], [CHIMNEY_HALF_SIZE * 0.85, CHIMNEY_HALF_SIZE * 0.85])
  const cap = subFrame(frame, [alongOffset, 0], [CHIMNEY_HALF_SIZE * 1.1, CHIMNEY_HALF_SIZE * 1.1])
  prism(soup, lower, ridgeHeight - 0.2, ridgeHeight + 0.1, brick, brick)
  prism(soup, upper, ridgeHeight + 0.1, ridgeHeight + 0.36, CHIMNEY_BAND_COLOR, CHIMNEY_BAND_COLOR)
  prism(soup, cap, ridgeHeight + 0.36, ridgeHeight + 0.41, brick, brick.clone().multiplyScalar(0.7))
}

function addChimney(soup: TriangleSoup, frame: OrientedFrame, style: BuildingStyle) {
  const brick = new Color(CHIMNEY_COLORS[style.seed % CHIMNEY_COLORS.length])
  const chimneyStyle = Math.floor(stableRandom(style.seed + 5) * CHIMNEY_STYLE_COUNT)
  if (chimneyStyle === 1) return addPottedChimney(soup, frame, style, brick)
  if (chimneyStyle === 2) return addTaperedChimney(soup, frame, style, brick)
  addBrickChimney(soup, frame, style, brick)
}

function addRidgeTiles(soup: TriangleSoup, frame: OrientedFrame, style: BuildingStyle) {
  const ridgeHeight = style.wallHeight + frame.halfWidth * ROOF_SLOPE + ROOF_LIFT
  const tiles = subFrame(frame, [0, 0], [frame.halfLength + EAVE_OVERHANG, RIDGE_HALF_WIDTH])
  const color = style.roof.clone().multiplyScalar(RIDGE_DARKNESS)
  prism(soup, tiles, ridgeHeight - 0.03, ridgeHeight + 0.04, color, color)
}

function addBaseWalls(soup: TriangleSoup, ring: UnitPoint[], topHeightAt: HeightAt, style: BuildingStyle) {
  wallBand(soup, ring, constantHeight(-SINK_DEPTH), constantHeight(PLINTH_HEIGHT), style.plinth)
  wallBand(soup, ring, constantHeight(PLINTH_HEIGHT), topHeightAt, style.facade)
}

function levelCount(wallHeight: number) {
  return Math.max(1, Math.round((wallHeight - GROUND_LEVEL_BASE) / LEVEL_HEIGHT))
}

function outwardNormal(start: UnitPoint, end: UnitPoint, length: number): UnitPoint {
  return [(end[1] - start[1]) / length, -(end[0] - start[0]) / length]
}

function facesStreet(start: UnitPoint, end: UnitPoint, length: number, streetFacing: UnitPoint) {
  const normal = outwardNormal(start, end, length)
  return normal[0] * streetFacing[0] + normal[1] * streetFacing[1] > STREET_FACING_MINIMUM
}

function isSideWall(start: UnitPoint, end: UnitPoint, length: number, streetFacing: UnitPoint) {
  const normal = outwardNormal(start, end, length)
  return Math.abs(normal[0] * streetFacing[0] + normal[1] * streetFacing[1]) < SIDE_WALL_DOT_LIMIT
}

function facadeEdgeIndices(ring: UnitPoint[], frame: OrientedFrame, longSidesOnly: boolean, streetFacing?: UnitPoint) {
  return ring.flatMap((start, index) => {
    const end = ring[(index + 1) % ring.length]
    const length = Math.hypot(end[0] - start[0], end[1] - start[1])
    if (length < MINIMUM_FACADE_LENGTH) return []
    if (streetFacing) return facesStreet(start, end, length, streetFacing) ? [index] : []
    const alignment = Math.abs(((end[0] - start[0]) * frame.alongAxis[0] + (end[1] - start[1]) * frame.alongAxis[1]) / length)
    if (longSidesOnly && alignment < LONG_SIDE_ALIGNMENT) return []
    return [index]
  })
}

function windowDressing(style: BuildingStyle): WindowDressing {
  const trim = trimColorFor(style.facade)
  if (stableRandom(style.seed + 17) >= SHUTTER_SHARE) return { trim }
  return { trim, shutter: SHUTTER_COLORS[style.seed % SHUTTER_COLORS.length] }
}

function hasBalcony(style: BuildingStyle, levels: number) {
  return levels >= 2 && stableRandom(style.seed + 23) < BALCONY_SHARE
}

function secondaryWindowRow(bottomHeight: number) {
  return { ...HOUSE_WINDOW_ROW, spacing: HOUSE_WINDOW_ROW.spacing * SECONDARY_WINDOW_SPACING_FACTOR, bottomHeight }
}

function addFacadeBands(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, style: BuildingStyle, levels: number, shape: RoofShape, trim: Color) {
  addPlinthBand(soup, start, end, PLINTH_HEIGHT, style.plinth)
  for (let level = 1; level < levels; level++) {
    addStringCourse(soup, start, end, FIRST_WINDOW_HEIGHT + level * LEVEL_HEIGHT - STRING_COURSE_GAP, trim)
  }
  if (shape === 'gable') {
    addFascia(soup, start, end, style.wallHeight, EAVE_OVERHANG, trim)
    addEaveShadow(soup, start, end, style.wallHeight, style.facade)
    return
  }
  addCornice(soup, start, end, style.wallHeight, shape === 'flat' ? CORNICE_OUTSET : PYRAMID_CORNICE_OUTSET, trim)
}

function addSecondaryWalls(soup: TriangleSoup, ring: UnitPoint[], mainEdgeIndices: number[], style: BuildingStyle, options: HouseOptions, levels: number, dressing: WindowDressing, shape: RoofShape) {
  const trim = dressing.trim!
  ring.forEach((start, edgeIndex) => {
    if (mainEdgeIndices.includes(edgeIndex)) return
    const end = ring[(edgeIndex + 1) % ring.length]
    const length = Math.hypot(end[0] - start[0], end[1] - start[1])
    if (length < MINIMUM_FACADE_LENGTH) return
    if (options.blankSideWalls && options.streetFacing && isSideWall(start, end, length, options.streetFacing)) return
    for (let level = 0; level < levels; level++) {
      addWindowRow(soup, start, end, secondaryWindowRow(FIRST_WINDOW_HEIGHT + level * LEVEL_HEIGHT), -1, dressing)
    }
    addFacadeBands(soup, start, end, style, levels, shape, trim)
  })
}

function addFacadeDetails(soup: TriangleSoup, ring: UnitPoint[], frame: OrientedFrame, style: BuildingStyle, options: HouseOptions, shape: RoofShape) {
  const edgeIndices = facadeEdgeIndices(ring, frame, shape === 'gable', options.streetFacing)
  if (edgeIndices.length === 0) return
  const doorEdgeIndex = edgeIndices[style.seed % edgeIndices.length]
  const levels = levelCount(style.wallHeight)
  const dressing = windowDressing(style)
  const trim = dressing.trim!
  edgeIndices.forEach((edgeIndex, facadeNumber) => {
    const start = ring[edgeIndex]
    const end = ring[(edgeIndex + 1) % ring.length]
    const hasDoor = options.hasDoor && edgeIndex === doorEdgeIndex
    const doorSlot = Math.floor(slotCount(start, end, HOUSE_WINDOW_ROW.spacing) / 2)
    for (let level = 0; level < levels; level++) {
      const row = { ...HOUSE_WINDOW_ROW, bottomHeight: FIRST_WINDOW_HEIGHT + level * LEVEL_HEIGHT }
      addWindowRow(soup, start, end, row, hasDoor && level === 0 ? doorSlot : -1, dressing)
    }
    addFacadeBands(soup, start, end, style, levels, shape, trim)
    if (shape !== 'flat') addGutter(soup, start, end, style.wallHeight)
    if (facadeNumber === 0) addDrainpipe(soup, start, end, style.wallHeight)
    if (!hasDoor) return
    const slots = slotCount(start, end, HOUSE_WINDOW_ROW.spacing)
    const doorFraction = (doorSlot + 0.5) / slots
    addDoor(soup, start, end, doorFraction, DOOR_WIDTH, DOOR_HEIGHT, new Color(DOOR_COLORS[style.seed % DOOR_COLORS.length]), trim)
    if (hasBalcony(style, levels)) addBalcony(soup, start, end, doorFraction, FIRST_WINDOW_HEIGHT + LEVEL_HEIGHT - 0.04, trim)
  })
  addSecondaryWalls(soup, ring, edgeIndices, style, options, levels, dressing, shape)
}

function addPavedApron(details: TriangleSoup, ring: UnitPoint[], style: BuildingStyle) {
  if (style.wallHeight < APARTMENT_WALL_HEIGHT) return
  flatCap(details, outsetRing(ring, APRON_WIDTH), APRON_LIFT, APRON_COLOR)
}

export function addHouse(structure: TriangleSoup, details: TriangleSoup, outline: UnitPoint[], style: BuildingStyle, options: HouseOptions) {
  asEntity('building', () => {
    const ring = withoutNearDuplicates(outline, NEAR_DUPLICATE_DISTANCE)
    const frame = orientedFrame(ring)
    recordSolid('building', frame)
    const shape = options.roofShape ?? roofShape(ring, frame)
    addPavedApron(details, ring, style)
    if (shape === 'gable') {
      addBaseWalls(structure, withRidgeCrossings(ring, frame), gableHeightAt(frame, style.wallHeight), style)
      addGableRoof(structure, ring, frame, style)
      if (options.hasChimney) addChimney(structure, frame, style)
      addRidgeTiles(details, frame, style)
      addFacadeDetails(details, ring, frame, style, options, shape)
      return
    }
    if (shape === 'pyramid') {
      addBaseWalls(structure, ring, constantHeight(style.wallHeight), style)
      pyramidRoof(structure, ring, style.wallHeight, Math.min(frame.halfWidth, 0.9) * 1.1, EAVE_OVERHANG, style.roof)
      addFacadeDetails(details, ring, frame, style, options, shape)
      return
    }
    addBaseWalls(structure, ring, constantHeight(style.wallHeight), style)
    parapetedRoof(structure, ring, style.wallHeight, PARAPET_HEIGHT, style.facade, style.roof)
    addFacadeDetails(details, ring, frame, style, options, shape)
  })
}
