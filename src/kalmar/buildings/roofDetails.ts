import type { Color, Vector3 } from 'three'
import { pointFromFrame, type OrientedFrame } from './orientedFrame'
import { surfacePoint } from './primitives'
import type { TriangleSoup } from './triangleSoup'
import { addWindow } from './facade'
import { wallSurface } from './wallTrim'

export interface GableRoof {
  frame: OrientedFrame
  eaveHeight: number
  slope: number
  overhang: number
  lift: number
}

export interface DormerColors {
  roof: Color
  cheek: Color
  trim: Color
}

const TILE_COURSE_SPACING = 0.13
const TILE_COURSE_WIDTH = 0.022
const TILE_COURSE_LIFT = 0.006
const TILE_COURSE_DARKNESS = 0.8
const BARGE_BOARD_HEIGHT = 0.07
const BARGE_BOARD_RISE = 0.012
const BARGE_BOARD_OUTSET = 0.003
const DORMER_HALF_WIDTH = 0.15
const DORMER_SILL_RISE = 0.14
const DORMER_FACE_HEIGHT = 0.22
const DORMER_ROOF_SLOPE = 0.85
const DORMER_EAVE_OVERHANG = 0.035
const DORMER_FRONT_OVERHANG = 0.04
const DORMER_RIDGE_CLEARANCE = 0.06
const DORMER_WINDOW = { width: 0.14, height: 0.14, spacing: 1 }
const DORMER_WINDOW_RISE = 0.04

function roofHeight(roof: GableRoof, across: number) {
  return roof.eaveHeight + (roof.frame.halfWidth - Math.abs(across)) * roof.slope + roof.lift
}

function acrossForHeight(roof: GableRoof, height: number) {
  return roof.frame.halfWidth - (height - roof.eaveHeight - roof.lift) / roof.slope
}

function roofPoint(roof: GableRoof, along: number, across: number, height: number) {
  return surfacePoint(pointFromFrame(roof.frame, along, across), height)
}

function horizontalDirection(roof: GableRoof, along: number, across: number): Vector3 {
  return roofPoint(roof, along, across, roof.eaveHeight).sub(roofPoint(roof, 0, 0, roof.eaveHeight))
}

function addTileCourse(soup: TriangleSoup, roof: GableRoof, across: number, side: number, color: Color) {
  const halfLength = roof.frame.halfLength + roof.overhang
  const upper = across - side * TILE_COURSE_WIDTH
  const lowerHeight = roofHeight(roof, across) + TILE_COURSE_LIFT
  const upperHeight = roofHeight(roof, upper) + TILE_COURSE_LIFT
  soup.addOutwardTriangle(
    roofPoint(roof, -halfLength, across, lowerHeight),
    roofPoint(roof, halfLength, across, lowerHeight),
    roofPoint(roof, halfLength, upper, upperHeight),
    color,
  )
  soup.addOutwardTriangle(
    roofPoint(roof, -halfLength, across, lowerHeight),
    roofPoint(roof, halfLength, upper, upperHeight),
    roofPoint(roof, -halfLength, upper, upperHeight),
    color,
  )
}

export function addRoofTileCourses(soup: TriangleSoup, roof: GableRoof, roofColor: Color) {
  const color = roofColor.clone().multiplyScalar(TILE_COURSE_DARKNESS)
  const eaveAcross = roof.frame.halfWidth + roof.overhang
  const courseCount = Math.floor(eaveAcross / TILE_COURSE_SPACING) - 1
  for (const side of [-1, 1]) {
    for (let course = 1; course <= courseCount; course++) addTileCourse(soup, roof, side * (eaveAcross - course * TILE_COURSE_SPACING), side, color)
  }
}

function addBargeBoard(soup: TriangleSoup, roof: GableRoof, end: number, side: number, color: Color) {
  const along = end * (roof.frame.halfLength + roof.overhang + BARGE_BOARD_OUTSET)
  const eaveAcross = side * (roof.frame.halfWidth + roof.overhang)
  const eaveTop = roofHeight(roof, eaveAcross) + BARGE_BOARD_RISE
  const ridgeTop = roofHeight(roof, 0) + BARGE_BOARD_RISE
  const facing = horizontalDirection(roof, end, 0)
  const corners = [
    roofPoint(roof, along, eaveAcross, eaveTop - BARGE_BOARD_HEIGHT),
    roofPoint(roof, along, 0, ridgeTop - BARGE_BOARD_HEIGHT),
    roofPoint(roof, along, 0, ridgeTop),
    roofPoint(roof, along, eaveAcross, eaveTop),
  ]
  soup.addFacingTriangle(corners[0], corners[1], corners[2], facing, color)
  soup.addFacingTriangle(corners[0], corners[2], corners[3], facing, color)
}

export function addBargeBoards(soup: TriangleSoup, roof: GableRoof, color: Color) {
  for (const end of [-1, 1]) {
    for (const side of [-1, 1]) addBargeBoard(soup, roof, end, side, color)
  }
}

function dormerHeights(roof: GableRoof) {
  const sill = roof.eaveHeight + roof.lift + DORMER_SILL_RISE
  const eave = sill + DORMER_FACE_HEIGHT
  const ridge = eave + DORMER_HALF_WIDTH * DORMER_ROOF_SLOPE
  return { sill, eave, ridge }
}

export function fitsDormer(roof: GableRoof) {
  return dormerHeights(roof).ridge + DORMER_RIDGE_CLEARANCE < roofHeight(roof, 0)
}

function addDormerFace(soup: TriangleSoup, roof: GableRoof, along: number, side: number, colors: DormerColors) {
  const { sill, eave, ridge } = dormerHeights(roof)
  const front = side * acrossForHeight(roof, sill)
  const facing = horizontalDirection(roof, 0, side)
  const [left, right] = [along - DORMER_HALF_WIDTH, along + DORMER_HALF_WIDTH]
  soup.addFacingTriangle(roofPoint(roof, left, front, sill), roofPoint(roof, right, front, sill), roofPoint(roof, right, front, eave), facing, colors.cheek)
  soup.addFacingTriangle(roofPoint(roof, left, front, sill), roofPoint(roof, right, front, eave), roofPoint(roof, left, front, eave), facing, colors.cheek)
  soup.addFacingTriangle(roofPoint(roof, left, front, eave), roofPoint(roof, right, front, eave), roofPoint(roof, along, front, ridge), facing, colors.cheek)
}

function addDormerCheeks(soup: TriangleSoup, roof: GableRoof, along: number, side: number, colors: DormerColors) {
  const { sill, eave } = dormerHeights(roof)
  const front = side * acrossForHeight(roof, sill)
  const back = side * acrossForHeight(roof, eave)
  for (const end of [-1, 1]) {
    const cheekAlong = along + end * DORMER_HALF_WIDTH
    soup.addFacingTriangle(
      roofPoint(roof, cheekAlong, front, sill),
      roofPoint(roof, cheekAlong, front, eave),
      roofPoint(roof, cheekAlong, back, eave),
      horizontalDirection(roof, end, 0),
      colors.cheek,
    )
  }
}

function addDormerRoof(soup: TriangleSoup, roof: GableRoof, along: number, side: number, colors: DormerColors) {
  const { sill, eave, ridge } = dormerHeights(roof)
  const front = side * (acrossForHeight(roof, sill) + DORMER_FRONT_OVERHANG)
  const eaveBack = side * acrossForHeight(roof, eave - DORMER_EAVE_OVERHANG * DORMER_ROOF_SLOPE)
  const ridgeBack = side * acrossForHeight(roof, ridge)
  const eaveDrop = eave - DORMER_EAVE_OVERHANG * DORMER_ROOF_SLOPE
  for (const end of [-1, 1]) {
    const eaveAlong = along + end * (DORMER_HALF_WIDTH + DORMER_EAVE_OVERHANG)
    const corners = [
      roofPoint(roof, eaveAlong, front, eaveDrop),
      roofPoint(roof, along, front, ridge),
      roofPoint(roof, along, ridgeBack, ridge),
      roofPoint(roof, eaveAlong, eaveBack, eaveDrop),
    ]
    soup.addOutwardTriangle(corners[0], corners[1], corners[2], colors.roof)
    soup.addOutwardTriangle(corners[0], corners[2], corners[3], colors.roof)
  }
}

function addDormerWindow(soup: TriangleSoup, roof: GableRoof, along: number, side: number, colors: DormerColors) {
  const { sill } = dormerHeights(roof)
  const front = side * acrossForHeight(roof, sill)
  const left = pointFromFrame(roof.frame, along - side * DORMER_HALF_WIDTH, front)
  const right = pointFromFrame(roof.frame, along + side * DORMER_HALF_WIDTH, front)
  const outward = wallSurface(left, right).outwardDirection.dot(horizontalDirection(roof, 0, side)) > 0
  const [start, end] = outward ? [left, right] : [right, left]
  addWindow(soup, start, end, 0.5, { ...DORMER_WINDOW, bottomHeight: sill + DORMER_WINDOW_RISE }, { trim: colors.trim })
}

export function addDormer(soup: TriangleSoup, roof: GableRoof, along: number, side: number, colors: DormerColors) {
  addDormerFace(soup, roof, along, side, colors)
  addDormerCheeks(soup, roof, along, side, colors)
  addDormerRoof(soup, roof, along, side, colors)
  addDormerWindow(soup, roof, along, side, colors)
}
