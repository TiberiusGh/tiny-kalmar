import { Color, ShapeUtils, Vector2 } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { addDoor, addWindowRow, slotCount } from './facade'
import { orientedFrame, outsetRing, pointInFrame, subFrame, withoutNearDuplicates, type OrientedFrame } from './orientedFrame'
import { constantHeight, parapetedRoof, prism, pyramidRoof, surfacePoint, wallBand, type HeightAt } from './primitives'
import type { BuildingStyle } from './palette'
import type { TriangleSoup } from './triangleSoup'

type RoofShape = 'gable' | 'pyramid' | 'flat'

export interface HouseOptions {
  hasChimney: boolean
  hasDoor: boolean
  roofShape?: RoofShape
  streetFacing?: UnitPoint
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

function addChimney(soup: TriangleSoup, frame: OrientedFrame, style: BuildingStyle) {
  const ridgeHeight = style.wallHeight + frame.halfWidth * ROOF_SLOPE
  const alongOffset = (style.seed % 2 === 0 ? 1 : -1) * frame.halfLength * 0.45
  const brick = new Color(CHIMNEY_COLORS[style.seed % CHIMNEY_COLORS.length])
  const stack = subFrame(frame, [alongOffset, 0], [CHIMNEY_HALF_SIZE, CHIMNEY_HALF_SIZE])
  const cap = subFrame(frame, [alongOffset, 0], [CHIMNEY_HALF_SIZE * 1.35, CHIMNEY_HALF_SIZE * 1.35])
  prism(soup, stack, ridgeHeight - 0.2, ridgeHeight + 0.28, brick, brick)
  prism(soup, cap, ridgeHeight + 0.28, ridgeHeight + 0.33, brick.clone().multiplyScalar(0.7), brick.clone().multiplyScalar(0.7))
}

function addBaseWalls(soup: TriangleSoup, ring: UnitPoint[], topHeightAt: HeightAt, style: BuildingStyle) {
  wallBand(soup, ring, constantHeight(-SINK_DEPTH), constantHeight(PLINTH_HEIGHT), style.plinth)
  wallBand(soup, ring, constantHeight(PLINTH_HEIGHT), topHeightAt, style.facade)
}

function levelCount(wallHeight: number) {
  return Math.max(1, Math.round((wallHeight - GROUND_LEVEL_BASE) / LEVEL_HEIGHT))
}

function facesStreet(start: UnitPoint, end: UnitPoint, length: number, streetFacing: UnitPoint) {
  const outwardEast = (end[1] - start[1]) / length
  const outwardNorth = -(end[0] - start[0]) / length
  return outwardEast * streetFacing[0] + outwardNorth * streetFacing[1] > STREET_FACING_MINIMUM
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

function addFacadeDetails(soup: TriangleSoup, ring: UnitPoint[], frame: OrientedFrame, style: BuildingStyle, options: HouseOptions, longSidesOnly: boolean) {
  const edgeIndices = facadeEdgeIndices(ring, frame, longSidesOnly, options.streetFacing)
  if (edgeIndices.length === 0) return
  const doorEdgeIndex = edgeIndices[style.seed % edgeIndices.length]
  const levels = levelCount(style.wallHeight)
  for (const edgeIndex of edgeIndices) {
    const start = ring[edgeIndex]
    const end = ring[(edgeIndex + 1) % ring.length]
    const hasDoor = options.hasDoor && edgeIndex === doorEdgeIndex
    const doorSlot = Math.floor(slotCount(start, end, HOUSE_WINDOW_ROW.spacing) / 2)
    for (let level = 0; level < levels; level++) {
      const row = { ...HOUSE_WINDOW_ROW, bottomHeight: FIRST_WINDOW_HEIGHT + level * LEVEL_HEIGHT }
      addWindowRow(soup, start, end, row, hasDoor && level === 0 ? doorSlot : -1)
    }
    if (!hasDoor) continue
    const slots = slotCount(start, end, HOUSE_WINDOW_ROW.spacing)
    addDoor(soup, start, end, (doorSlot + 0.5) / slots, DOOR_WIDTH, DOOR_HEIGHT, new Color(DOOR_COLORS[style.seed % DOOR_COLORS.length]))
  }
}

export function addHouse(structure: TriangleSoup, details: TriangleSoup, outline: UnitPoint[], style: BuildingStyle, options: HouseOptions) {
  const ring = withoutNearDuplicates(outline, NEAR_DUPLICATE_DISTANCE)
  const frame = orientedFrame(ring)
  const shape = options.roofShape ?? roofShape(ring, frame)
  if (shape === 'gable') {
    addBaseWalls(structure, withRidgeCrossings(ring, frame), gableHeightAt(frame, style.wallHeight), style)
    addGableRoof(structure, ring, frame, style)
    if (options.hasChimney) addChimney(structure, frame, style)
    addFacadeDetails(details, ring, frame, style, options, true)
    return
  }
  if (shape === 'pyramid') {
    addBaseWalls(structure, ring, constantHeight(style.wallHeight), style)
    pyramidRoof(structure, ring, style.wallHeight, Math.min(frame.halfWidth, 0.9) * 1.1, EAVE_OVERHANG, style.roof)
    addFacadeDetails(details, ring, frame, style, options, false)
    return
  }
  addBaseWalls(structure, ring, constantHeight(style.wallHeight), style)
  parapetedRoof(structure, ring, style.wallHeight, PARAPET_HEIGHT, style.facade, style.roof)
  addFacadeDetails(details, ring, frame, style, options, false)
}
