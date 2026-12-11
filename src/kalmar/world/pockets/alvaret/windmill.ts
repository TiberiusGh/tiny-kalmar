import { asEntity } from '../../sceneEntities'
import { Color, type Vector3 } from 'three'
import { lathe, prism, surfacePoint } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import { addSlantedBox } from '../../slantedBox'

const BODY_HALF_DEPTH = 0.4
const BODY_HALF_WIDTH = 0.33
const BODY_BOTTOM = 0.6
const BODY_TOP = 1.5
const ROOF_RISE = 0.42
const ROOF_OVERHANG = 0.06
const HUB_HEIGHT = 1.3
const SAIL_COUNT = 4
const SAIL_LENGTH = 1.25
const SAIL_INNER = 0.22
const SAIL_WIDTH = 0.36
const STOCK_HALF_WIDTH = 0.035
const RAIL_HALF_WIDTH = 0.015
const SLAT_COUNT = 7
const POST_RADIUS = 0.08
const TRESTLE_REACH = 0.42
const TRESTLE_TOP = 0.42
const LADDER_FOOT_DISTANCE = 1.0
const LADDER_HALF_SPAN = 0.12
const LADDER_RUNG_COUNT = 5
const BOARD_SPACING = 0.16
const BOARD_LIFT = 0.012

export const TAR_BLACK = new Color('#2b2622')
export const WEATHERED_GREY = new Color('#8c8478')

const COLORS = {
  stone: new Color('#b9b3a4'),
  roof: new Color('#3a322d'),
  beam: new Color('#2f261f'),
  sail: new Color('#3a2f28'),
  post: new Color('#4a3b30'),
  boardLine: new Color('#1d1a17'),
  door: new Color('#5a3a26'),
}

function sailPlanePoint(hub: UnitPoint, angle: number, distance: number, side: number) {
  const armDirection: UnitPoint = [Math.sin(angle), Math.cos(angle)]
  const armSide: UnitPoint = [Math.cos(angle), -Math.sin(angle)]
  return surfacePoint([hub[0], hub[1] + armDirection[0] * distance + armSide[0] * side], HUB_HEIGHT + armDirection[1] * distance + armSide[1] * side)
}

function doubleSidedQuad(soup: TriangleSoup, corners: Vector3[], facing: Vector3, color: Color) {
  for (const side of [facing, facing.clone().negate()]) {
    soup.addFacingTriangle(corners[0], corners[1], corners[2], side, color)
    soup.addFacingTriangle(corners[0], corners[2], corners[3], side, color)
  }
}

function addSailStrip(soup: TriangleSoup, hub: UnitPoint, angle: number, along: [number, number], side: [number, number], color: Color) {
  const forward = surfacePoint([hub[0] + 1, hub[1]], 0).sub(surfacePoint(hub, 0))
  const corners = [
    sailPlanePoint(hub, angle, along[0], side[0]),
    sailPlanePoint(hub, angle, along[0], side[1]),
    sailPlanePoint(hub, angle, along[1], side[1]),
    sailPlanePoint(hub, angle, along[1], side[0]),
  ]
  doubleSidedQuad(soup, corners, forward, color)
}

export function addSail(soup: TriangleSoup, hub: UnitPoint, angle: number) {
  addSailStrip(soup, hub, angle, [0.08, SAIL_LENGTH], [-STOCK_HALF_WIDTH, STOCK_HALF_WIDTH], COLORS.beam)
  addSailStrip(soup, hub, angle, [SAIL_INNER, SAIL_LENGTH], [SAIL_WIDTH - RAIL_HALF_WIDTH, SAIL_WIDTH + RAIL_HALF_WIDTH], COLORS.sail)
  for (let slat = 0; slat < SLAT_COUNT; slat++) {
    const distance = SAIL_INNER + ((SAIL_LENGTH - SAIL_INNER) * slat) / (SLAT_COUNT - 1)
    addSailStrip(soup, hub, angle, [distance - RAIL_HALF_WIDTH, distance + RAIL_HALF_WIDTH], [STOCK_HALF_WIDTH, SAIL_WIDTH], COLORS.sail)
  }
}

function addTrestle(soup: TriangleSoup, base: UnitPoint) {
  lathe(
    soup,
    base,
    [
      { radius: POST_RADIUS, height: -0.05 },
      { radius: POST_RADIUS, height: BODY_BOTTOM },
    ],
    6,
    COLORS.post,
  )
  for (const [eastSign, northSign] of [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1],
  ]) {
    const foot: UnitPoint = [base[0] + eastSign * TRESTLE_REACH, base[1] + northSign * TRESTLE_REACH]
    prism(soup, frameAt(foot, 0.08, 0.08), -0.05, 0.1, COLORS.stone, COLORS.stone)
    const reach = Math.hypot(TRESTLE_REACH, TRESTLE_REACH)
    addSlantedBox(soup, {
      start: foot,
      end: [base[0] + eastSign * POST_RADIUS * 0.7, base[1] + northSign * POST_RADIUS * 0.7],
      halfWidth: 0.025,
      bottomHeightAt: (point) => 0.1 + ((reach - Math.hypot(point[0] - base[0], point[1] - base[1])) / reach) * (TRESTLE_TOP - 0.1),
      topHeightAt: (point) => 0.16 + ((reach - Math.hypot(point[0] - base[0], point[1] - base[1])) / reach) * (TRESTLE_TOP - 0.1),
      sideColor: COLORS.post,
      topColor: COLORS.post,
      hasEndCaps: true,
    })
  }
}

function addGableRoof(soup: TriangleSoup, base: UnitPoint) {
  const halfDepth = BODY_HALF_DEPTH + ROOF_OVERHANG
  const halfWidth = BODY_HALF_WIDTH + ROOF_OVERHANG
  const eave = (east: number, side: number) => surfacePoint([base[0] + east, base[1] + side * halfWidth], BODY_TOP - ROOF_OVERHANG * 0.8)
  const ridge = (east: number) => surfacePoint([base[0] + east, base[1]], BODY_TOP + ROOF_RISE)
  for (const side of [-1, 1]) {
    soup.addOutwardTriangle(eave(-halfDepth, side), eave(halfDepth, side), ridge(halfDepth), COLORS.roof)
    soup.addOutwardTriangle(eave(-halfDepth, side), ridge(halfDepth), ridge(-halfDepth), COLORS.roof)
  }
  for (const east of [-BODY_HALF_DEPTH, BODY_HALF_DEPTH]) {
    const gable = [
      surfacePoint([base[0] + east, base[1] - BODY_HALF_WIDTH], BODY_TOP),
      surfacePoint([base[0] + east, base[1] + BODY_HALF_WIDTH], BODY_TOP),
      surfacePoint([base[0] + east, base[1]], BODY_TOP + ROOF_RISE - 0.04),
    ]
    const outward = surfacePoint([base[0] + east * 2, base[1]], BODY_TOP).sub(surfacePoint(base, BODY_TOP))
    soup.addFacingTriangle(gable[0], gable[1], gable[2], outward, COLORS.boardLine)
  }
}

function addBodyBoards(soup: TriangleSoup, base: UnitPoint) {
  const boardCount = Math.floor((BODY_HALF_WIDTH * 2) / BOARD_SPACING)
  for (let board = 1; board < boardCount; board++) {
    const north = base[1] - BODY_HALF_WIDTH + board * BOARD_SPACING
    for (const east of [-1, 1])
      prism(
        soup,
        frameAt([base[0] + east * (BODY_HALF_DEPTH + BOARD_LIFT / 2), north], BOARD_LIFT, 0.01),
        BODY_BOTTOM + 0.04,
        BODY_TOP - 0.02,
        COLORS.boardLine,
        COLORS.boardLine,
      )
  }
}

function addLadderAndTail(soup: TriangleSoup, base: UnitPoint) {
  const backEast = base[0] - BODY_HALF_DEPTH
  const footEast = backEast - LADDER_FOOT_DISTANCE
  const heightAt = (east: number) => BODY_BOTTOM * ((east - footEast) / (backEast - footEast))
  for (const side of [-1, 1]) {
    addSlantedBox(soup, {
      start: [footEast, base[1] + side * LADDER_HALF_SPAN],
      end: [backEast, base[1] + side * LADDER_HALF_SPAN],
      halfWidth: 0.02,
      bottomHeightAt: ([east]) => heightAt(east),
      topHeightAt: ([east]) => heightAt(east) + 0.05,
      sideColor: COLORS.beam,
      topColor: COLORS.beam,
      hasEndCaps: true,
    })
  }
  for (let rung = 1; rung <= LADDER_RUNG_COUNT; rung++) {
    const east = footEast + ((backEast - footEast) * rung) / (LADDER_RUNG_COUNT + 1)
    prism(soup, frameAt([east, base[1]], 0.015, LADDER_HALF_SPAN), heightAt(east) + 0.02, heightAt(east) + 0.05, COLORS.beam, COLORS.beam)
  }
  prism(soup, frameAt([backEast - 0.01, base[1]], 0.01, 0.13), BODY_BOTTOM + 0.04, BODY_BOTTOM + 0.6, COLORS.door, COLORS.door)
}

export function addPostWindmill(soup: TriangleSoup, base: UnitPoint, sailAngle: number, bodyColor: Color) {
  asEntity('building', () => {
    addTrestle(soup, base)
    prism(soup, frameAt(base, BODY_HALF_DEPTH, BODY_HALF_WIDTH), BODY_BOTTOM, BODY_TOP, bodyColor, bodyColor)
    addBodyBoards(soup, base)
    addGableRoof(soup, base)
    const hub: UnitPoint = [base[0] + BODY_HALF_DEPTH + 0.1, base[1]]
    prism(soup, frameAt([base[0] + BODY_HALF_DEPTH + 0.05, base[1]], 0.07, 0.06), HUB_HEIGHT - 0.06, HUB_HEIGHT + 0.06, COLORS.beam, COLORS.beam)
    prism(soup, frameAt(hub, 0.06, 0.09), HUB_HEIGHT - 0.09, HUB_HEIGHT + 0.09, COLORS.beam, COLORS.beam)
    for (let sail = 0; sail < SAIL_COUNT; sail++) addSail(soup, hub, sailAngle + (sail * Math.PI * 2) / SAIL_COUNT)
    addLadderAndTail(soup, base)
  })
}
