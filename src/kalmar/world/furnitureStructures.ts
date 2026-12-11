import { asEntity } from './sceneEntities'
import { Color } from 'three'
import type { OrientedFrame } from '../buildings/orientedFrame'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { box, cuboid, dome, localSpace, polygonBoard, post, type LocalSpace } from './propShapes'
import { lathe } from '../buildings/primitives'
import { frameAt } from './decor'
import { registerBenchSeat } from './benchSeats'
import { recordSolid } from './solidFootprints'

const STALL_WOOD = new Color('#a37650')
const SHELTER_SEAT_HEIGHT = 0.45
const STALL_WOOD_LIGHT = new Color('#b8875c')
const STALL_WOOD_DARK = new Color('#7a5536')
const PRICE_BOARD = new Color('#2f3a40')
const STALL_TOP = new Color('#d9b88a')
const STALL_POLE = new Color('#6b4a33')
const AWNING_WHITE = new Color('#f7f4ea')
const GOODS_COLORS = ['#d9453d', '#f2a33a', '#7bbf5a', '#b58be0'].map((hex) => new Color(hex))
const SHELTER_ROOF = new Color('#2f6f8f')
const SHELTER_ROOF_UNDERSIDE = new Color('#d9dde0')
const SHELTER_BENCH_LIGHT = new Color('#b8875c')
const TIMETABLE_FRAME = new Color('#3f4a52')
const POSTER_COLOR = new Color('#f2a33a')
const SHELTER_FRAME = new Color('#3f4a52')
const SHELTER_GLASS = new Color('#bfdbe6')
const SHELTER_BENCH = new Color('#a37650')
const SIGN_BLUE = new Color('#2f6f8f')
const SIGN_WHITE = new Color('#f7f4ea')
const AWNING_STRIPES = 6
const AWNING_BACK = { top: 1.85, bottom: 1.79 }
const AWNING_FRONT = { top: 1.55, bottom: 1.4 }
const AWNING_OVERHANG = 0.25

function frameHeadingDegrees(frame: OrientedFrame) {
  return (Math.atan2(frame.alongAxis[1], frame.alongAxis[0]) * 180) / Math.PI
}

function addAwningValance(structure: TriangleSoup, space: LocalSpace, halfLength: number, halfWidth: number, stripeColor: Color, lift: number) {
  const scallopCount = Math.max(4, Math.round((halfLength * 2 + 0.2) / 0.16))
  const scallopLength = (halfLength * 2 + 0.2) / scallopCount
  const frontAcross = halfWidth + AWNING_OVERHANG
  const outward = space.position(0, 1, 0).sub(space.position(0, 0, 0))
  for (let scallop = 0; scallop < scallopCount; scallop++) {
    const start = -halfLength - 0.1 + scallop * scallopLength
    const [left, right] = [
      space.position(start, frontAcross, AWNING_FRONT.bottom + lift),
      space.position(start + scallopLength, frontAcross, AWNING_FRONT.bottom + lift),
    ]
    const tip = space.position(start + scallopLength / 2, frontAcross + 0.005, AWNING_FRONT.bottom + lift - 0.09)
    const color = scallop % 2 === 0 ? stripeColor : AWNING_WHITE
    structure.addFacingTriangle(left, right, tip, outward, color)
    structure.addFacingTriangle(left, tip, right, outward.clone().negate(), color)
  }
}

export function addAwning(structure: TriangleSoup, space: LocalSpace, halfLength: number, halfWidth: number, stripeColor: Color, lift = 0) {
  const stripeLength = (halfLength * 2 + 0.2) / AWNING_STRIPES
  for (let stripe = 0; stripe < AWNING_STRIPES; stripe++) {
    const [start, end] = [-halfLength - 0.1 + stripe * stripeLength, -halfLength - 0.1 + (stripe + 1) * stripeLength]
    const edge = (along: number, across: number, height: number) => space.position(along, across, height)
    const corners = [
      edge(start, -halfWidth, AWNING_BACK.bottom + lift),
      edge(end, -halfWidth, AWNING_BACK.bottom + lift),
      edge(end, -halfWidth, AWNING_BACK.top + lift),
      edge(start, -halfWidth, AWNING_BACK.top + lift),
      edge(start, halfWidth + AWNING_OVERHANG, AWNING_FRONT.bottom + lift),
      edge(end, halfWidth + AWNING_OVERHANG, AWNING_FRONT.bottom + lift),
      edge(end, halfWidth + AWNING_OVERHANG, AWNING_FRONT.top + lift),
      edge(start, halfWidth + AWNING_OVERHANG, AWNING_FRONT.top + lift),
    ]
    cuboid(structure, corners, stripe % 2 === 0 ? stripeColor : AWNING_WHITE)
  }
  addAwningValance(structure, space, halfLength, halfWidth, stripeColor, lift)
}

function addStallCounter(structure: TriangleSoup, space: LocalSpace, halfLength: number, halfWidth: number) {
  box(structure, space, { along: 0, across: 0, halfLength: halfLength - 0.03, halfWidth: halfWidth - 0.03, bottom: 0.04, top: 0.58 }, STALL_WOOD_DARK)
  const plankCount = Math.max(3, Math.round((halfLength * 2) / 0.16))
  const plankLength = (halfLength * 2 - 0.06) / plankCount
  for (let plank = 0; plank < plankCount; plank++) {
    const along = -halfLength + 0.03 + (plank + 0.5) * plankLength
    const color = plank % 2 === 0 ? STALL_WOOD : STALL_WOOD_LIGHT
    box(structure, space, { along, across: halfWidth - 0.025, halfLength: plankLength / 2 - 0.006, halfWidth: 0.012, bottom: 0.06, top: 0.56 }, color)
  }
  box(structure, space, { along: 0, across: 0, halfLength, halfWidth, bottom: 0.58, top: 0.62 }, STALL_TOP)
  box(structure, space, { along: 0, across: halfWidth - 0.025, halfLength: halfLength - 0.03, halfWidth: 0.015, bottom: 0.02, top: 0.08 }, STALL_POLE)
}

function addProduceTray(structure: TriangleSoup, space: LocalSpace, along: number, halfLength: number, goodsColor: Color) {
  box(structure, space, { along, across: 0.04, halfLength, halfWidth: 0.16, bottom: 0.62, top: 0.69 }, STALL_WOOD_LIGHT, STALL_WOOD_DARK)
  const columns = Math.max(2, Math.round((halfLength * 2) / 0.08))
  for (let column = 0; column < columns; column++) {
    for (const across of [-0.06, 0.04, 0.13]) {
      const fruitAlong = along - halfLength + ((column + 0.5) / columns) * halfLength * 2
      dome(structure, space.point(fruitAlong, across), 0.045, 0.66 + (across < 0 ? 0.02 : 0), goodsColor, 5)
    }
  }
}

function addPriceSign(structure: TriangleSoup, space: LocalSpace, halfLength: number, halfWidth: number) {
  box(structure, space, { along: halfLength * 0.55, across: halfWidth + 0.005, halfLength: 0.1, halfWidth: 0.008, bottom: 0.3, top: 0.46 }, PRICE_BOARD)
  box(structure, space, { along: halfLength * 0.55, across: halfWidth + 0.012, halfLength: 0.07, halfWidth: 0.003, bottom: 0.37, top: 0.39 }, AWNING_WHITE)
}

function addProduceTrays(structure: TriangleSoup, space: LocalSpace, halfLength: number) {
  const trayCount = halfLength > 0.6 ? 3 : 2
  const traySpacing = (halfLength * 2 - 0.12) / trayCount
  for (let tray = 0; tray < trayCount; tray++) {
    const along = -halfLength + 0.06 + (tray + 0.5) * traySpacing
    addProduceTray(structure, space, along, traySpacing / 2 - 0.02, GOODS_COLORS[tray % GOODS_COLORS.length])
  }
}

export function addMarketStall(structure: TriangleSoup, frame: OrientedFrame, awningColor: Color) {
  asEntity('stall', () => {
    recordSolid('stall', frame)
    const space = localSpace(frame.centre, frameHeadingDegrees(frame))
    const { halfLength, halfWidth } = frame
    addStallCounter(structure, space, halfLength, halfWidth)
    for (const along of [-halfLength + 0.05, halfLength - 0.05]) {
      for (const across of [-halfWidth + 0.05, halfWidth - 0.05]) post(structure, space.point(along, across), 0.03, 0, 1.8, STALL_POLE)
    }
    addAwning(structure, space, halfLength, halfWidth, awningColor)
    addProduceTrays(structure, space, halfLength)
    addPriceSign(structure, space, halfLength, halfWidth)
  })
}

function addShelterBench(structure: TriangleSoup, space: LocalSpace) {
  ;[-0.17, -0.1, -0.03].forEach((across, index) => {
    box(
      structure,
      space,
      { along: 0, across, halfLength: 0.55, halfWidth: 0.03, bottom: 0.41, top: SHELTER_SEAT_HEIGHT },
      index === 1 ? SHELTER_BENCH_LIGHT : SHELTER_BENCH,
    )
  })
  for (const along of [-0.45, 0.45]) {
    box(structure, space, { along, across: -0.1, halfLength: 0.025, halfWidth: 0.1, bottom: 0.37, top: 0.41 }, SHELTER_FRAME)
    box(structure, space, { along, across: -0.16, halfLength: 0.025, halfWidth: 0.025, bottom: 0, top: 0.41 }, SHELTER_FRAME)
  }
  registerBenchSeat(structure, {
    position: space.position(0, -0.05, 0),
    facing: space
      .position(0, 1, 0)
      .sub(space.position(0, 0, 0))
      .normalize(),
    seatHeight: SHELTER_SEAT_HEIGHT,
  })
}

function addBusSign(structure: TriangleSoup, space: LocalSpace) {
  const signPoint = space.point(1.1, 0.1)
  lathe(
    structure,
    signPoint,
    [
      { radius: 0.05, height: 0 },
      { radius: 0.035, height: 0.05 },
      { radius: 0.03, height: 2.42 },
    ],
    6,
    SHELTER_FRAME,
  )
  const signSpace = localSpace(signPoint, space.headingDegrees)
  polygonBoard(
    structure,
    signSpace,
    [
      [-0.17, -0.02],
      [0.17, -0.02],
      [0.17, 0.02],
      [-0.17, 0.02],
    ],
    2.0,
    2.4,
    SIGN_BLUE,
    SIGN_BLUE,
  )
  for (const side of [-1, 1]) {
    box(structure, signSpace, { along: 0, across: side * 0.03, halfLength: 0.13, halfWidth: 0.012, bottom: 2.08, top: 2.32 }, SIGN_WHITE)
    box(structure, signSpace, { along: 0, across: side * 0.04, halfLength: 0.06, halfWidth: 0.006, bottom: 2.14, top: 2.24 }, SIGN_BLUE)
  }
  box(structure, signSpace, { along: 0, across: 0.04, halfLength: 0.09, halfWidth: 0.02, bottom: 1.25, top: 1.6 }, TIMETABLE_FRAME)
  box(structure, signSpace, { along: 0, across: 0.061, halfLength: 0.07, halfWidth: 0.002, bottom: 1.29, top: 1.56 }, SIGN_WHITE)
}

function addShelterWalls(structure: TriangleSoup, space: LocalSpace) {
  box(structure, space, { along: 0, across: -0.3, halfLength: 0.8, halfWidth: 0.012, bottom: 0.12, top: 1.66 }, SHELTER_GLASS)
  box(structure, space, { along: -0.8, across: 0, halfLength: 0.012, halfWidth: 0.3, bottom: 0.12, top: 1.66 }, SHELTER_GLASS)
  for (const along of [-0.8, 0, 0.8]) box(structure, space, { along, across: -0.3, halfLength: 0.035, halfWidth: 0.035, bottom: 0, top: 1.72 }, SHELTER_FRAME)
  box(structure, space, { along: -0.8, across: 0.28, halfLength: 0.035, halfWidth: 0.035, bottom: 0, top: 1.72 }, SHELTER_FRAME)
  for (const [bottom, top] of [
    [0.08, 0.13],
    [1.66, 1.72],
  ]) {
    box(structure, space, { along: 0, across: -0.3, halfLength: 0.8, halfWidth: 0.025, bottom, top }, SHELTER_FRAME)
    box(structure, space, { along: -0.8, across: 0, halfLength: 0.025, halfWidth: 0.3, bottom, top }, SHELTER_FRAME)
  }
  box(structure, space, { along: 0.55, across: -0.3, halfLength: 0.22, halfWidth: 0.03, bottom: 0.6, top: 1.5 }, SHELTER_FRAME)
  box(structure, space, { along: 0.55, across: -0.3, halfLength: 0.18, halfWidth: 0.035, bottom: 0.65, top: 1.45 }, POSTER_COLOR)
  box(structure, space, { along: 0.55, across: -0.3, halfLength: 0.12, halfWidth: 0.04, bottom: 1.1, top: 1.3 }, SIGN_WHITE)
}

function addShelterRoof(structure: TriangleSoup, space: LocalSpace) {
  box(structure, space, { along: 0, across: 0, halfLength: 0.9, halfWidth: 0.42, bottom: 1.72, top: 1.76 }, SHELTER_ROOF_UNDERSIDE)
  box(structure, space, { along: 0, across: 0, halfLength: 0.92, halfWidth: 0.44, bottom: 1.76, top: 1.84 }, SHELTER_ROOF)
  box(structure, space, { along: 0, across: 0.44, halfLength: 0.92, halfWidth: 0.006, bottom: 1.78, top: 1.82 }, SIGN_WHITE)
}

export function addBusStop(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  asEntity('busStop', () => {
    recordSolid('busStop', frameAt(point, 0.8, 0.3, headingDegrees))
    const space = localSpace(point, headingDegrees)
    addShelterRoof(structure, space)
    addShelterWalls(structure, space)
    addShelterBench(structure, space)
    addBusSign(structure, space)
  })
}
