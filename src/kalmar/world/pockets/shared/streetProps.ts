import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { pointFromFrame, rectangleRing } from '../../../buildings/orientedFrame'
import { lathe, prism, pyramidRoof } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBike } from '../../furniture'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { box, localSpace, rod, rodPath, wavyFlag, type LocalSpace } from '../../propShapes'
import { recordSolid } from '../../solidFootprints'

const RACK_COLOR = new Color('#6b727c')
const POLE_COLOR = new Color('#e8e2d0')
const BIKE_SPACING = 0.5
const WARM_WHITE = new Color('#f6f2e8')
const KIOSK_TRIM = new Color('#f6f2e8')
const KIOSK_DARK = new Color('#3a3f45')
const KIOSK_GROOVE_SHADE = 0.86
const MENU_BOARD = new Color('#2f3a40')
const MENU_CHALK = new Color('#f4f1e8')
const ICE_CREAM_COLORS = ['#f5b8c8', '#fff3d6', '#8a5a3c'].map((hex) => new Color(hex))
const CAFE_IRON = new Color('#2f3a40')
const PARASOL_PANELS = 8
const PARASOL_EDGE_HEIGHT = 1.15
const PARASOL_RADIUS = 0.8
const BANNER_COLUMNS = [0, 0.2, 0.4, 0.6, 0.8, 1]
const BANNER_ROWS = [0, 0.15, 0.85, 1]

function addKioskWalls(structure: TriangleSoup, space: LocalSpace, wallColor: Color) {
  box(structure, space, { along: 0, across: 0, halfLength: 0.8, halfWidth: 0.55, bottom: 0, top: 1.2 }, wallColor)
  const grooveColor = wallColor.clone().multiplyScalar(KIOSK_GROOVE_SHADE)
  for (let board = -3; board <= 3; board++) {
    if (Math.abs(board) <= 1) continue
    box(structure, space, { along: board * 0.2, across: -0.55, halfLength: 0.012, halfWidth: 0.008, bottom: 0.05, top: 1.15 }, grooveColor)
  }
  for (const along of [-0.8, 0.8]) {
    for (const across of [-0.55, 0.55]) box(structure, space, { along, across, halfLength: 0.035, halfWidth: 0.035, bottom: 0, top: 1.2 }, KIOSK_TRIM)
  }
  box(structure, space, { along: 0, across: 0, halfLength: 0.83, halfWidth: 0.58, bottom: 0, top: 0.06 }, KIOSK_DARK)
}

function addServiceWindow(structure: TriangleSoup, space: LocalSpace, awningColor: Color) {
  box(structure, space, { along: 0, across: -0.555, halfLength: 0.34, halfWidth: 0.01, bottom: 0.62, top: 1.02 }, KIOSK_DARK)
  box(structure, space, { along: 0, across: -0.565, halfLength: 0.38, halfWidth: 0.012, bottom: 1.02, top: 1.06 }, KIOSK_TRIM)
  for (const along of [-0.38, 0.38]) box(structure, space, { along, across: -0.565, halfLength: 0.03, halfWidth: 0.012, bottom: 0.6, top: 1.06 }, KIOSK_TRIM)
  ICE_CREAM_COLORS.forEach((color, index) => {
    lathe(
      structure,
      space.point(-0.18 + index * 0.18, -0.5),
      [
        { radius: 0.05, height: 0.62 },
        { radius: 0.06, height: 0.7 },
        { radius: 0.03, height: 0.75 },
        { radius: 0, height: 0.76 },
      ],
      6,
      color,
    )
  })
  const awningBack = (along: number) => space.position(along, -0.56, 1.12)
  const awningFront = (along: number) => space.position(along, -0.82, 0.96)
  for (let stripe = 0; stripe < 6; stripe++) {
    const [start, end] = [-0.45 + stripe * 0.15, -0.45 + (stripe + 1) * 0.15]
    const color = stripe % 2 === 0 ? awningColor : WARM_WHITE
    structure.addQuad(awningBack(start), awningBack(end), awningFront(end), awningFront(start), color)
    structure.addQuad(awningBack(start), awningFront(start), awningFront(end), awningBack(end), color)
  }
}

function addMenuBoard(structure: TriangleSoup, space: LocalSpace) {
  for (const along of [0.45, 0.65]) rod(structure, space.position(along, -0.6, 0), space.position(along, -0.62, 0.48), 0.01, KIOSK_TRIM, 3)
  box(structure, space, { along: 0.55, across: -0.62, halfLength: 0.1, halfWidth: 0.01, bottom: 0.2, top: 0.46 }, MENU_BOARD)
  for (const height of [0.27, 0.33, 0.39])
    box(structure, space, { along: 0.55, across: -0.632, halfLength: 0.06, halfWidth: 0.003, bottom: height, top: height + 0.015 }, MENU_CHALK)
}

export function addKiosk(parts: PocketParts, centre: UnitPoint, headingDegrees: number, wallColor: Color, awningColor: Color) {
  asEntity('kiosk', () => {
    const frame = frameAt(centre, 0.8, 0.55, headingDegrees)
    recordSolid('kiosk', frame)
    const space = localSpace(centre, headingDegrees)
    addKioskWalls(parts.structure, space, wallColor)
    prism(parts.structure, frameAt(centre, 0.86, 0.61, headingDegrees), 1.2, 1.26, KIOSK_TRIM, KIOSK_TRIM)
    pyramidRoof(parts.structure, rectangleRing(frame), 1.26, 0.45, 0.12, awningColor)
    lathe(
      parts.structure,
      centre,
      [
        { radius: 0.05, height: 1.68 },
        { radius: 0.06, height: 1.74 },
        { radius: 0, height: 1.84 },
      ],
      6,
      KIOSK_TRIM,
    )
    const counter = frameAt(pointFromFrame(frame, 0, -0.62), 0.7, 0.07, headingDegrees)
    prism(parts.structure, counter, 0.55, 0.62, WARM_WHITE, WARM_WHITE)
    for (const along of [-0.6, 0.6]) rod(parts.structure, space.position(along, -0.56, 0.4), space.position(along, -0.66, 0.55), 0.012, KIOSK_DARK, 3)
    addServiceWindow(parts.details, space, awningColor)
    addMenuBoard(parts.structure, space)
  })
}

function addRackHoops(structure: TriangleSoup, rackSpace: LocalSpace, along: number) {
  for (const offset of [-0.07, 0.07]) {
    const at = (across: number, height: number) => rackSpace.position(along + offset, across, height)
    rodPath(structure, [at(-0.16, 0.03), at(-0.16, 0.24), at(-0.12, 0.3), at(0.12, 0.3), at(0.16, 0.24), at(0.16, 0.03)], 0.014, RACK_COLOR, 4)
  }
}

export function addBikeRack(parts: PocketParts, start: UnitPoint, headingDegrees: number, bikeCount: number) {
  const length = bikeCount * BIKE_SPACING
  const rack = frameAt(pointFromFrame(frameAt(start, 0, 0, headingDegrees), length / 2, 0), length / 2, 0.04, headingDegrees)
  const rackSpace = localSpace(rack.centre, headingDegrees)
  const bikeSlots = Array.from({ length: bikeCount }, (_, bike) => -length / 2 + (bike + 0.5) * BIKE_SPACING)
  asEntity('bikeRack', () => {
    for (const across of [-0.16, 0.16])
      box(parts.structure, rackSpace, { along: 0, across, halfLength: length / 2, halfWidth: 0.025, bottom: 0, top: 0.04 }, RACK_COLOR)
    prism(parts.structure, rack, 0, 0.03, RACK_COLOR, RACK_COLOR)
    for (const along of bikeSlots) addRackHoops(parts.structure, rackSpace, along)
  })
  for (const along of bikeSlots) addBike(parts.structure, pointFromFrame(rack, along, 0.25), headingDegrees + 90)
}

function canopyPoint(space: LocalSpace, angle: number, radius: number, height: number) {
  return space.position(Math.cos(angle) * radius, Math.sin(angle) * radius, height)
}

function addCanopyPanels(structure: TriangleSoup, space: LocalSpace, color: Color) {
  const apex = space.position(0, 0, 1.62)
  for (let panel = 0; panel < PARASOL_PANELS; panel++) {
    const [startAngle, endAngle] = [(panel / PARASOL_PANELS) * Math.PI * 2, ((panel + 1) / PARASOL_PANELS) * Math.PI * 2]
    const middleAngle = (startAngle + endAngle) / 2
    const panelColor = panel % 2 === 0 ? color : WARM_WHITE
    const edgeStart = canopyPoint(space, startAngle, PARASOL_RADIUS, PARASOL_EDGE_HEIGHT)
    const edgeEnd = canopyPoint(space, endAngle, PARASOL_RADIUS, PARASOL_EDGE_HEIGHT)
    const shoulderStart = canopyPoint(space, startAngle, PARASOL_RADIUS * 0.55, 1.46)
    const shoulderEnd = canopyPoint(space, endAngle, PARASOL_RADIUS * 0.55, 1.46)
    structure.addOutwardTriangle(shoulderStart, shoulderEnd, apex, panelColor)
    structure.addOutwardTriangle(edgeStart, edgeEnd, shoulderEnd, panelColor)
    structure.addOutwardTriangle(edgeStart, shoulderEnd, shoulderStart, panelColor)
    const flapTip = canopyPoint(space, middleAngle, PARASOL_RADIUS * 0.97, PARASOL_EDGE_HEIGHT - 0.1)
    structure.addFacingTriangle(edgeStart, edgeEnd, flapTip, flapTip.clone().sub(space.position(0, 0, PARASOL_EDGE_HEIGHT)), panelColor)
    rod(structure, space.position(0, 0, 1.3), canopyPoint(space, startAngle, PARASOL_RADIUS * 0.6, 1.43), 0.008, POLE_COLOR, 3)
  }
}

export function addParasol(parts: PocketParts, point: UnitPoint, color: Color) {
  const space = localSpace(point, 0)
  lathe(
    parts.structure,
    point,
    [
      { radius: 0.18, height: 0 },
      { radius: 0.18, height: 0.04 },
      { radius: 0.06, height: 0.08 },
      { radius: 0, height: 0.09 },
    ],
    8,
    RACK_COLOR,
  )
  lathe(
    parts.structure,
    point,
    [
      { radius: 0.03, height: 0.08 },
      { radius: 0.025, height: 1.62 },
    ],
    6,
    POLE_COLOR,
  )
  lathe(
    parts.structure,
    point,
    [
      { radius: 0.035, height: 0.75 },
      { radius: 0.035, height: 0.82 },
    ],
    6,
    RACK_COLOR,
  )
  addCanopyPanels(parts.structure, space, color)
  lathe(
    parts.structure,
    point,
    [
      { radius: 0.03, height: 1.6 },
      { radius: 0.04, height: 1.65 },
      { radius: 0, height: 1.7 },
    ],
    6,
    POLE_COLOR,
  )
}

export function addFlag(parts: PocketParts, point: UnitPoint, color: Color) {
  asEntity('flagPole', () => {
    recordSolid('flagPole', frameAt(point, 0.06, 0.06))
    const space = localSpace(point, 0)
    lathe(
      parts.structure,
      point,
      [
        { radius: 0.06, height: 0 },
        { radius: 0.06, height: 0.06 },
        { radius: 0.04, height: 0.08 },
        { radius: 0.03, height: 2.6 },
      ],
      6,
      POLE_COLOR,
    )
    lathe(
      parts.structure,
      point,
      [
        { radius: 0.02, height: 2.6 },
        { radius: 0.045, height: 2.64 },
        { radius: 0, height: 2.69 },
      ],
      6,
      RACK_COLOR,
    )
    const outward = space
      .position(1, 0, 0)
      .sub(space.position(0, 0, 0))
      .normalize()
    const cloth = {
      hoist: space.position(0.03, 0, 1.9),
      outward,
      sideways: space
        .position(0, 1, 0)
        .sub(space.position(0, 0, 0))
        .normalize(),
      up: space
        .position(0, 0, 1)
        .sub(space.position(0, 0, 0))
        .normalize(),
      width: 0.6,
      height: 0.65,
    }
    const trim = color.getHSL({ h: 0, s: 0, l: 0 }).l > 0.8 ? RACK_COLOR : WARM_WHITE
    wavyFlag(parts.structure, cloth, BANNER_COLUMNS, BANNER_ROWS, (_, row) => (row === 1 ? color : trim))
    rod(parts.structure, space.position(0.03, 0, 2.55), space.position(0.63, 0, 2.55), 0.008, RACK_COLOR, 3)
  })
}

function addBistroChair(structure: TriangleSoup, point: UnitPoint, facingDegrees: number, seatColor: Color) {
  const space = localSpace(point, facingDegrees)
  for (const along of [-0.09, 0.09]) {
    for (const across of [-0.09, 0.09]) rod(structure, space.position(along * 1.25, across * 1.25, 0), space.position(along, across, 0.3), 0.01, CAFE_IRON, 3)
  }
  lathe(
    structure,
    point,
    [
      { radius: 0.13, height: 0.29 },
      { radius: 0.14, height: 0.32 },
      { radius: 0, height: 0.32 },
    ],
    8,
    seatColor,
  )
  const backAt = (angle: number, height: number) => space.position(-Math.cos(angle) * 0.13, Math.sin(angle) * 0.13, height)
  const backAngles = [-1.1, -0.55, 0, 0.55, 1.1]
  rodPath(
    structure,
    backAngles.map((angle) => backAt(angle, 0.58)),
    0.014,
    CAFE_IRON,
    4,
  )
  for (const angle of [-1.1, 0, 1.1]) rod(structure, backAt(angle, 0.32), backAt(angle, 0.58), 0.01, CAFE_IRON, 3)
  rodPath(
    structure,
    backAngles.map((angle) => backAt(angle, 0.45)),
    0.008,
    CAFE_IRON,
    3,
  )
}

export function addCafeTable(parts: PocketParts, point: UnitPoint, tableColor: Color) {
  asEntity('cafeTable', () => {
    recordSolid('cafeTable', frameAt(point, 0.69, 0.4))
    const space = localSpace(point, 0)
    for (let foot = 0; foot < 3; foot++) {
      const angle = (foot / 3) * Math.PI * 2 + Math.PI / 6
      rod(parts.structure, space.position(0, 0, 0.12), space.position(Math.cos(angle) * 0.2, Math.sin(angle) * 0.2, 0.01), 0.014, CAFE_IRON, 4)
    }
    lathe(
      parts.structure,
      point,
      [
        { radius: 0.04, height: 0.08 },
        { radius: 0.03, height: 0.14 },
        { radius: 0.025, height: 0.5 },
        { radius: 0.08, height: 0.55 },
      ],
      6,
      CAFE_IRON,
    )
    lathe(
      parts.structure,
      point,
      [
        { radius: 0.38, height: 0.55 },
        { radius: 0.4, height: 0.58 },
        { radius: 0.4, height: 0.61 },
        { radius: 0.38, height: 0.62 },
        { radius: 0, height: 0.62 },
      ],
      12,
      tableColor,
    )
    for (const side of [-1, 1]) addBistroChair(parts.structure, [point[0] + side * 0.53, point[1]], side > 0 ? 180 : 0, tableColor)
    lathe(
      parts.structure,
      space.point(0.05, 0.08),
      [
        { radius: 0.03, height: 0.62 },
        { radius: 0.035, height: 0.7 },
        { radius: 0.02, height: 0.72 },
      ],
      6,
      WARM_WHITE,
    )
  })
}
