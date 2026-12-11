import { asEntity } from '../world/sceneEntities'
import { Color, ShapeUtils, Vector2 } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { stableRandom } from '../meshParts'
import { addDoor, addDoorSurround, addWindowRow, slotCount, type WindowDressing } from './facade'
import {
  addBalcony,
  addBoardBattens,
  addCornerBoards,
  addCornerQuoins,
  addCornice,
  addDrainpipe,
  addEaveFrieze,
  addEaveShadow,
  addFascia,
  addGutter,
  addPlinthBand,
  addStringCourse,
  type Doorway,
  type HeightAlongWall,
  type WallOpening,
} from './houseTrim'
import { orientedFrame, outsetRing, pointFromFrame, pointInFrame, subFrame, withoutNearDuplicates, type OrientedFrame } from './orientedFrame'
import { constantHeight, flatCap, lathe, parapetedRoof, prism, pyramidRoof, surfacePoint, wallBand, type HeightAt } from './primitives'
import { houseTrimColor, isTimber, type BuildingStyle } from './palette'
import { addBargeBoards, addDormer, addRoofTileCourses, fitsDormer, type GableRoof } from './roofDetails'
import type { TriangleSoup } from './triangleSoup'
import { recordSolid } from '../world/solidFootprints'
import { recordChimneyTop } from '../world/signsOfLife'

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
const ROOF_PITCH_DEGREES = [40, 36, 44, 38, 42]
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
const HOUSE_WINDOW_ROW = { width: 0.2, height: 0.28, spacing: 0.55 }
const FIRST_WINDOW_HEIGHT = 0.4
const DOOR_WIDTH = 0.28
const DOOR_HEIGHT = 0.5
const DOOR_COLORS = ['#6b4432', '#2f5d62', '#8a3b32', '#3d4f7a']
const CHIMNEY_COLORS = ['#9a5d4a', '#d9cdb5']
const CHIMNEY_HALF_SIZE = 0.07
const CHIMNEY_STYLE_COUNT = 3
const CHIMNEY_TOP_ABOVE_RIDGE = 0.42
const SMOKING_CHIMNEY_SHARE = 0.34
const CHIMNEY_POT_COLOR = new Color('#4a4038')
const CHIMNEY_BAND_COLOR = new Color('#efe6d2')
const CORNICE_OUTSET = 0.06
const PYRAMID_CORNICE_OUTSET = 0.05
const STRING_COURSE_GAP = 0.09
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
const HOOD_SHARE = 0.65
const QUOIN_SHARE = 0.55
const FLOWER_SHARE = 0.4
const FLOWER_COLORS = ['#d9455f', '#f09ab4', '#e8c547', '#b8487e'].map((hex) => new Color(hex))
const DORMER_SHARE = 0.6
const DORMER_MINIMUM_LENGTH = 1.2
const TWIN_DORMER_MINIMUM_LENGTH = 1.9
const BATTEN_DARKNESS = 0.74
const QUOIN_LIGHTENING = 0.35
const WINDOW_COLUMN_HALF_WIDTH = HOUSE_WINDOW_ROW.width / 2 + 0.04
const SHUTTER_COLUMN_EXTRA = 0.07
const WINDOW_OPENING_DROP = 0.1
const WINDOW_OPENING_RISE = 0.07
const DOOR_COLUMN_HALF_WIDTH = DOOR_WIDTH / 2 + 0.12
const DOOR_OPENING_RISE = 0.2
const DOORWAY_MARGIN = 0.06
const CORNICE_CLEARANCE = 0.05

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

function roofSlope(style: BuildingStyle) {
  const degrees = ROOF_PITCH_DEGREES[style.seed % ROOF_PITCH_DEGREES.length]
  return Math.tan((degrees * Math.PI) / 180)
}

function gableHeightAt(frame: OrientedFrame, style: BuildingStyle): HeightAt {
  const slope = roofSlope(style)
  return (point) => {
    const [, across] = pointInFrame(frame, point)
    return style.wallHeight + (frame.halfWidth - Math.abs(across)) * slope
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

function isOnRidge(frame: OrientedFrame, point: UnitPoint) {
  return Math.abs(acrossAt(frame, point)) < 1e-9
}

function gableApexesBetween(frame: OrientedFrame, start: UnitPoint, end: UnitPoint): UnitPoint[] {
  const startAlong = pointInFrame(frame, start)[0]
  const endAlong = pointInFrame(frame, end)[0]
  const direction = Math.sign(endAlong - startAlong)
  return [-direction * frame.halfLength, direction * frame.halfLength]
    .filter((along) => (along - startAlong) * (endAlong - along) > 0)
    .map((along) => pointFromFrame(frame, along, 0))
}

function withGableApexPoints(slope: UnitPoint[], frame: OrientedFrame) {
  return slope.flatMap((start, index) => {
    const end = slope[(index + 1) % slope.length]
    if (!isOnRidge(frame, start) || !isOnRidge(frame, end)) return [start]
    return [start, ...gableApexesBetween(frame, start, end)]
  })
}

function addGableRoof(soup: TriangleSoup, ring: UnitPoint[], frame: OrientedFrame, style: BuildingStyle) {
  const roofHeightAt = gableHeightAt(frame, style)
  const eaveRing = outsetRing(ring, EAVE_OVERHANG)
  for (const side of [-1, 1]) {
    const slope = withGableApexPoints(clippedToRoofSide(eaveRing, frame, side), frame)
    if (slope.length < 3) continue
    const corners = slope.map((point) => surfacePoint(point, roofHeightAt(point) + ROOF_LIFT))
    const contour = slope.map(([east, north]) => new Vector2(east, north))
    for (const [a, b, c] of ShapeUtils.triangulateShape(contour, [])) soup.addOutwardTriangle(corners[a], corners[b], corners[c], style.roof)
  }
}

function chimneyBase(frame: OrientedFrame, style: BuildingStyle) {
  const alongOffset = (style.seed % 2 === 0 ? 1 : -1) * frame.halfLength * 0.45
  const ridgeHeight = style.wallHeight + frame.halfWidth * roofSlope(style)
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
    lathe(
      soup,
      potCentre,
      [
        { radius: 0.04, height: ridgeHeight + 0.26 },
        { radius: 0.04, height: ridgeHeight + 0.38 },
        { radius: 0.05, height: ridgeHeight + 0.42 },
      ],
      6,
      CHIMNEY_POT_COLOR,
    )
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

function recordSmokingChimney(frame: OrientedFrame, style: BuildingStyle) {
  if (stableRandom(style.seed + 9) >= SMOKING_CHIMNEY_SHARE) return
  const { alongOffset, ridgeHeight } = chimneyBase(frame, style)
  recordChimneyTop(surfacePoint(pointFromFrame(frame, alongOffset, 0), ridgeHeight + CHIMNEY_TOP_ABOVE_RIDGE))
}

function addChimney(soup: TriangleSoup, frame: OrientedFrame, style: BuildingStyle) {
  recordSmokingChimney(frame, style)
  const brick = new Color(CHIMNEY_COLORS[style.seed % CHIMNEY_COLORS.length])
  const chimneyStyle = Math.floor(stableRandom(style.seed + 5) * CHIMNEY_STYLE_COUNT)
  if (chimneyStyle === 1) return addPottedChimney(soup, frame, style, brick)
  if (chimneyStyle === 2) return addTaperedChimney(soup, frame, style, brick)
  addBrickChimney(soup, frame, style, brick)
}

function addRidgeTiles(soup: TriangleSoup, frame: OrientedFrame, style: BuildingStyle) {
  const ridgeHeight = style.wallHeight + frame.halfWidth * roofSlope(style) + ROOF_LIFT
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

interface HouseFacades {
  ring: UnitPoint[]
  frame: OrientedFrame
  style: BuildingStyle
  options: HouseOptions
  shape: RoofShape
  levels: number
  dressing: WindowDressing
  trim: Color
  hasQuoins: boolean
}

function shutterDressing(style: BuildingStyle): WindowDressing {
  if (stableRandom(style.seed + 17) >= SHUTTER_SHARE) return {}
  return { shutter: SHUTTER_COLORS[style.seed % SHUTTER_COLORS.length] }
}

function hoodDressing(style: BuildingStyle, trim: Color): WindowDressing {
  if (isTimber(style)) return {}
  if (stableRandom(style.seed + 29) >= HOOD_SHARE) return {}
  return { hood: trim }
}

function windowDressing(style: BuildingStyle, trim: Color): WindowDressing {
  return { trim, ...shutterDressing(style), ...hoodDressing(style, trim) }
}

function groundFloorDressing(house: HouseFacades): WindowDressing {
  if (stableRandom(house.style.seed + 31) >= FLOWER_SHARE) return house.dressing
  return { ...house.dressing, flowers: FLOWER_COLORS[house.style.seed % FLOWER_COLORS.length] }
}

function hasCornerQuoins(style: BuildingStyle, dressing: WindowDressing) {
  if (isTimber(style) || dressing.shutter) return false
  return stableRandom(style.seed + 37) < QUOIN_SHARE
}

function hasBalcony(style: BuildingStyle, levels: number) {
  return levels >= 2 && stableRandom(style.seed + 23) < BALCONY_SHARE
}

function secondaryWindowRow(bottomHeight: number) {
  return { ...HOUSE_WINDOW_ROW, spacing: HOUSE_WINDOW_ROW.spacing * SECONDARY_WINDOW_SPACING_FACTOR, bottomHeight }
}

function pointAlong(start: UnitPoint, end: UnitPoint, fraction: number): UnitPoint {
  return [start[0] + (end[0] - start[0]) * fraction, start[1] + (end[1] - start[1]) * fraction]
}

function wallTopAt(house: HouseFacades, start: UnitPoint, end: UnitPoint): HeightAlongWall {
  if (house.shape !== 'gable') return () => house.style.wallHeight - CORNICE_CLEARANCE
  const heightAt = gableHeightAt(house.frame, house.style)
  return (fraction) => heightAt(pointAlong(start, end, fraction))
}

function windowOpening(centreFraction: number, level: number, dressing: WindowDressing): WallOpening {
  const bottomHeight = FIRST_WINDOW_HEIGHT + level * LEVEL_HEIGHT
  const halfWidth = WINDOW_COLUMN_HALF_WIDTH + (dressing.shutter ? SHUTTER_COLUMN_EXTRA : 0)
  return { centreFraction, halfWidth, bottom: bottomHeight - WINDOW_OPENING_DROP, top: bottomHeight + HOUSE_WINDOW_ROW.height + WINDOW_OPENING_RISE }
}

function doorOpening(centreFraction: number): WallOpening {
  return { centreFraction, halfWidth: DOOR_COLUMN_HALF_WIDTH, bottom: 0, top: DOOR_HEIGHT + DOOR_OPENING_RISE }
}

function slotOpenings(centreFraction: number, levels: number, dressing: WindowDressing, isDoorSlot: boolean) {
  return Array.from({ length: levels }, (_, level) =>
    isDoorSlot && level === 0 ? doorOpening(centreFraction) : windowOpening(centreFraction, level, dressing),
  )
}

function facadeOpenings(start: UnitPoint, end: UnitPoint, spacing: number, house: HouseFacades, doorSlot: number): WallOpening[] {
  const count = slotCount(start, end, spacing)
  return Array.from({ length: count }, (_, slot) => slotOpenings((slot + 0.5) / count, house.levels, house.dressing, slot === doorSlot)).flat()
}

function addCladding(soup: TriangleSoup, house: HouseFacades, start: UnitPoint, end: UnitPoint, openings: WallOpening[]) {
  const { style } = house
  if (isTimber(style)) {
    const topAt = wallTopAt(house, start, end)
    addCornerBoards(soup, start, end, PLINTH_HEIGHT, topAt, house.trim)
    addBoardBattens(soup, start, end, PLINTH_HEIGHT, topAt, openings, style.facade.clone().multiplyScalar(BATTEN_DARKNESS))
    return
  }
  if (house.hasQuoins)
    addCornerQuoins(soup, start, end, PLINTH_HEIGHT, style.wallHeight - CORNICE_CLEARANCE * 2, style.facade.clone().lerp(house.trim, QUOIN_LIGHTENING))
}

function addFacadeBands(soup: TriangleSoup, house: HouseFacades, start: UnitPoint, end: UnitPoint, doorway?: Doorway) {
  const { style, shape, trim } = house
  addPlinthBand(soup, start, end, PLINTH_HEIGHT, style.plinth, doorway)
  if (!isTimber(style)) {
    for (let level = 1; level < house.levels; level++) addStringCourse(soup, start, end, FIRST_WINDOW_HEIGHT + level * LEVEL_HEIGHT - STRING_COURSE_GAP, trim)
  }
  if (shape === 'gable') {
    addFascia(soup, start, end, style.wallHeight, EAVE_OVERHANG, trim)
    addEaveShadow(soup, start, end, style.wallHeight, style.facade)
    if (!isTimber(style)) addEaveFrieze(soup, start, end, style.wallHeight, trim)
    return
  }
  addCornice(soup, start, end, style.wallHeight, shape === 'flat' ? CORNICE_OUTSET : PYRAMID_CORNICE_OUTSET, trim)
}

function isBlankSideWall(house: HouseFacades, start: UnitPoint, end: UnitPoint, length: number) {
  const { options } = house
  return options.blankSideWalls === true && options.streetFacing !== undefined && isSideWall(start, end, length, options.streetFacing)
}

function addSecondaryWall(soup: TriangleSoup, house: HouseFacades, start: UnitPoint, end: UnitPoint) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1])
  if (length < MINIMUM_FACADE_LENGTH) return
  if (isBlankSideWall(house, start, end, length)) return addCladding(soup, house, start, end, [])
  for (let level = 0; level < house.levels; level++) {
    addWindowRow(soup, start, end, secondaryWindowRow(FIRST_WINDOW_HEIGHT + level * LEVEL_HEIGHT), -1, house.dressing)
  }
  addFacadeBands(soup, house, start, end)
  addCladding(soup, house, start, end, facadeOpenings(start, end, HOUSE_WINDOW_ROW.spacing * SECONDARY_WINDOW_SPACING_FACTOR, house, -1))
}

function addSecondaryWalls(soup: TriangleSoup, house: HouseFacades, mainEdgeIndices: number[]) {
  house.ring.forEach((start, edgeIndex) => {
    if (mainEdgeIndices.includes(edgeIndex)) return
    addSecondaryWall(soup, house, start, house.ring[(edgeIndex + 1) % house.ring.length])
  })
}

function addEntrance(soup: TriangleSoup, house: HouseFacades, start: UnitPoint, end: UnitPoint, doorFraction: number) {
  const doorColor = new Color(DOOR_COLORS[house.style.seed % DOOR_COLORS.length])
  addDoor(soup, start, end, doorFraction, DOOR_WIDTH, DOOR_HEIGHT, doorColor, house.trim)
  addDoorSurround(soup, start, end, doorFraction, DOOR_WIDTH, DOOR_HEIGHT, doorColor, house.trim)
  if (hasBalcony(house.style, house.levels)) addBalcony(soup, start, end, doorFraction, FIRST_WINDOW_HEIGHT + LEVEL_HEIGHT - 0.04, house.trim)
}

function addMainFacade(soup: TriangleSoup, house: HouseFacades, start: UnitPoint, end: UnitPoint, hasDoor: boolean, hasDrainpipe: boolean) {
  const slots = slotCount(start, end, HOUSE_WINDOW_ROW.spacing)
  const doorSlot = hasDoor ? Math.floor(slots / 2) : -1
  for (let level = 0; level < house.levels; level++) {
    const row = { ...HOUSE_WINDOW_ROW, bottomHeight: FIRST_WINDOW_HEIGHT + level * LEVEL_HEIGHT }
    addWindowRow(soup, start, end, row, level === 0 ? doorSlot : -1, level === 0 ? groundFloorDressing(house) : house.dressing)
  }
  const doorFraction = (doorSlot + 0.5) / slots
  addFacadeBands(soup, house, start, end, hasDoor ? { centreFraction: doorFraction, width: DOOR_WIDTH + DOORWAY_MARGIN } : undefined)
  addCladding(soup, house, start, end, facadeOpenings(start, end, HOUSE_WINDOW_ROW.spacing, house, doorSlot))
  if (house.shape !== 'flat') addGutter(soup, start, end, house.style.wallHeight)
  if (hasDrainpipe) addDrainpipe(soup, start, end, house.style.wallHeight)
  if (hasDoor) addEntrance(soup, house, start, end, doorFraction)
}

function houseFacades(ring: UnitPoint[], frame: OrientedFrame, style: BuildingStyle, options: HouseOptions, shape: RoofShape): HouseFacades {
  const trim = houseTrimColor(style)
  const dressing = windowDressing(style, trim)
  return { ring, frame, style, options, shape, levels: levelCount(style.wallHeight), dressing, trim, hasQuoins: hasCornerQuoins(style, dressing) }
}

function addFacadeDetails(soup: TriangleSoup, house: HouseFacades) {
  const { ring, style, options } = house
  const edgeIndices = facadeEdgeIndices(ring, house.frame, house.shape === 'gable', options.streetFacing)
  if (edgeIndices.length === 0) return
  const doorEdgeIndex = edgeIndices[style.seed % edgeIndices.length]
  edgeIndices.forEach((edgeIndex, facadeNumber) => {
    const hasDoor = options.hasDoor && edgeIndex === doorEdgeIndex
    addMainFacade(soup, house, ring[edgeIndex], ring[(edgeIndex + 1) % ring.length], hasDoor, facadeNumber === 0)
  })
  addSecondaryWalls(soup, house, edgeIndices)
}

function gableRoof(frame: OrientedFrame, style: BuildingStyle): GableRoof {
  return { frame, eaveHeight: style.wallHeight, slope: roofSlope(style), overhang: EAVE_OVERHANG, lift: ROOF_LIFT }
}

function streetSide(house: HouseFacades) {
  const facing = house.options.streetFacing
  if (!facing) return house.style.seed % 2 === 0 ? 1 : -1
  return facing[0] * house.frame.acrossAxis[0] + facing[1] * house.frame.acrossAxis[1] >= 0 ? 1 : -1
}

function dormerPositions(house: HouseFacades) {
  const { halfLength } = house.frame
  if (stableRandom(house.style.seed + 41) >= DORMER_SHARE) return []
  if (halfLength * 2 >= TWIN_DORMER_MINIMUM_LENGTH) return [-halfLength * 0.45, halfLength * 0.45]
  if (halfLength * 2 >= DORMER_MINIMUM_LENGTH) return [0]
  return []
}

function addDormers(soup: TriangleSoup, house: HouseFacades, roof: GableRoof) {
  if (!fitsDormer(roof)) return
  const colors = { roof: house.style.roof, cheek: house.style.facade, trim: house.trim }
  const side = streetSide(house)
  for (const along of dormerPositions(house)) addDormer(soup, roof, along, side, colors)
}

function addRoofDetails(soup: TriangleSoup, house: HouseFacades) {
  if (house.ring.length !== 4) return
  const roof = gableRoof(house.frame, house.style)
  addRoofTileCourses(soup, roof, house.style.roof)
  addBargeBoards(soup, roof, house.trim)
  addDormers(soup, house, roof)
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
      addBaseWalls(structure, withRidgeCrossings(ring, frame), gableHeightAt(frame, style), style)
      addGableRoof(structure, ring, frame, style)
      if (options.hasChimney) addChimney(structure, frame, style)
      addRidgeTiles(details, frame, style)
      const house = houseFacades(ring, frame, style, options, shape)
      addRoofDetails(details, house)
      addFacadeDetails(details, house)
      return
    }
    if (shape === 'pyramid') {
      addBaseWalls(structure, ring, constantHeight(style.wallHeight), style)
      pyramidRoof(structure, ring, style.wallHeight, Math.min(frame.halfWidth, 0.9) * 1.1, EAVE_OVERHANG, style.roof)
      addFacadeDetails(details, houseFacades(ring, frame, style, options, shape))
      return
    }
    addBaseWalls(structure, ring, constantHeight(style.wallHeight), style)
    parapetedRoof(structure, ring, style.wallHeight, PARAPET_HEIGHT, style.facade, style.roof)
    addFacadeDetails(details, houseFacades(ring, frame, style, options, shape))
  })
}
