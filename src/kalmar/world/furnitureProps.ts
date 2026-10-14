import { asEntity } from './sceneEntities'
import { Color } from 'three'
import { lathe } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { frameAt } from './decor'
import { addFaceLabel } from './signLabels'
import { recordSolid } from './solidFootprints'
import type { SignLabel } from './pocketKit'
import { beam, box, dome, localSpace, polygonBoard, post, seedFromPoint } from './propShapes'

const PLANTER_WOOD = new Color('#9a6b45')
const PLANTER_RIM = new Color('#7d5535')
const PLANTER_SOIL = new Color('#5e4630')
const PLANTER_LEAVES = new Color('#58a65c')
const BLOSSOM_COLORS = ['#f06a8b', '#f5c542', '#ffffff', '#b58be0', '#ff9d4d'].map((hex) => new Color(hex))
const BIKE_COLORS = ['#e5484d', '#3b8ed0', '#f2b630', '#4fb286', '#e07fb0'].map((hex) => new Color(hex))
const TYRE = new Color('#2b2d33')
const SADDLE = new Color('#3a2d28')
const BASKET = new Color('#c9a56a')
const POLE_WHITE = new Color('#f4f1e8')
const POLE_GOLD = new Color('#f2c14e')
const FLAG_BLUE = new Color('#006aa7')
const FLAG_YELLOW = new Color('#fecc00')
const SIGN_WOOD = new Color('#6b4a33')
const SIGN_STONE = new Color('#a39a8a')
const SIGN_BOARDS = ['#f2c14e', '#f4f1e8'].map((hex) => new Color(hex))
const BOARD_LENGTH = 0.55
const BOARD_HEIGHT = 0.2
const BOARD_HALF_THICKNESS = 0.02
const FIRST_BOARD_BOTTOM = 1.42
const BOARD_STEP = 0.26
const BOARD_HEADING_OFFSETS = [0, 160]
const CRATE_WOOD = new Color('#c68f55')
const CRATE_BAND = new Color('#8f6236')
const FRUIT_COLORS = ['#d9453d', '#f2a33a', '#7bbf5a'].map((hex) => new Color(hex))
const BARREL_WOOD = new Color('#a06b3f')
const BARREL_HOOP = new Color('#3f4a52')
const PAVING_CLEARANCE = 0.065
const WHEEL_SEGMENTS = 8
const BARREL_HEIGHT = 0.52

export function addPlanter(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  asEntity('planter', () => {
    recordSolid('planter', frameAt(point, 0.36, 0.17, headingDegrees))
    const space = localSpace(point, headingDegrees)
    box(structure, space, { along: 0, across: 0, halfLength: 0.36, halfWidth: 0.17, bottom: 0, top: 0.28 }, PLANTER_WOOD, PLANTER_SOIL)
    box(structure, space, { along: 0, across: 0, halfLength: 0.3, halfWidth: 0.12, bottom: 0.26, top: 0.36 }, PLANTER_LEAVES)
    for (const side of [-1, 1]) box(structure, space, { along: side * 0.3, across: 0, halfLength: 0.05, halfWidth: 0.19, bottom: 0.02, top: 0.1 }, PLANTER_RIM)
    const seed = seedFromPoint(point)
    ;[-0.24, -0.08, 0.08, 0.24].forEach((along, index) => {
      const across = index % 2 === 0 ? 0.05 : -0.05
      dome(structure, space.point(along, across), 0.09, 0.34, BLOSSOM_COLORS[(seed + index) % BLOSSOM_COLORS.length])
    })
  })
}

function addWheel(structure: TriangleSoup, space: ReturnType<typeof localSpace>, centreAlong: number, radius: number) {
  const ringPoint = (step: number) => {
    const angle = (step / WHEEL_SEGMENTS) * Math.PI * 2
    return space.position(centreAlong + Math.cos(angle) * radius, 0, radius + Math.sin(angle) * radius)
  }
  for (let step = 0; step < WHEEL_SEGMENTS; step++) beam(structure, ringPoint(step), ringPoint(step + 1), 0.022, TYRE)
}

export function addBike(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  asEntity('bike', () => {
    recordSolid('bike', frameAt(point, 0.42, 0.06, headingDegrees))
    const space = localSpace(point, headingDegrees, PAVING_CLEARANCE)
    const frameColor = BIKE_COLORS[seedFromPoint(point) % BIKE_COLORS.length]
    const rearHub = space.position(-0.3, 0, 0.21)
    const frontHub = space.position(0.3, 0, 0.21)
    const pedals = space.position(0, 0, 0.2)
    const saddleTop = space.position(-0.1, 0, 0.5)
    const headTop = space.position(0.2, 0, 0.52)
    const handlebarLeft = space.position(0.2, 0.19, 0.58)
    const handlebarRight = space.position(0.2, -0.19, 0.58)
    addWheel(structure, space, -0.3, 0.21)
    addWheel(structure, space, 0.3, 0.21)
    for (const [from, to] of [[rearHub, pedals], [pedals, saddleTop], [rearHub, saddleTop], [saddleTop, headTop], [pedals, headTop], [headTop, frontHub]]) beam(structure, from, to, 0.02, frameColor)
    beam(structure, headTop, space.position(0.2, 0, 0.58), 0.02, frameColor)
    beam(structure, handlebarLeft, handlebarRight, 0.02, frameColor)
    beam(structure, rearHub, space.position(-0.42, 0, 0.42), 0.015, TYRE)
    beam(structure, space.position(-0.42, 0.06, 0.42), space.position(-0.42, -0.06, 0.42), 0.015, TYRE)
    beam(structure, rearHub, space.position(-0.2, 0, 0.12), 0.01, TYRE)
    box(structure, space, { along: -0.12, across: 0, halfLength: 0.08, halfWidth: 0.05, bottom: 0.5, top: 0.55 }, SADDLE)
    box(structure, space, { along: 0.36, across: 0, halfLength: 0.07, halfWidth: 0.1, bottom: 0.42, top: 0.55 }, BASKET)
  })
}

export interface SignpostOptions {
  labels: SignLabel[]
  texts: string[]
  headings?: number[]
}

function signBoardOutline(): [number, number][] {
  return [[-0.05, -BOARD_HALF_THICKNESS], [BOARD_LENGTH, -BOARD_HALF_THICKNESS], [BOARD_LENGTH + 0.09, 0], [BOARD_LENGTH, BOARD_HALF_THICKNESS], [-0.05, BOARD_HALF_THICKNESS]]
}

function addBoardLabels(labels: SignLabel[], boardSpace: ReturnType<typeof localSpace>, text: string, bottom: number) {
  for (const side of [1, -1]) {
    addFaceLabel(labels, boardSpace, { text, along: BOARD_LENGTH / 2, across: side * BOARD_HALF_THICKNESS, height: bottom + BOARD_HEIGHT / 2, faceAlong: 0, faceAcross: side, width: BOARD_LENGTH - 0.1, style: 'board' })
  }
}

export function addSignpost(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0, options?: SignpostOptions) {
  asEntity('signpost', () => {
    recordSolid('signpost', frameAt(point, 0.1, 0.1, headingDegrees))
    lathe(structure, point, [{ radius: 0.1, height: 0 }, { radius: 0.08, height: 0.12 }], 6, SIGN_STONE)
    post(structure, point, 0.04, 0.1, 1.75, SIGN_WOOD)
    const boardCount = options ? options.texts.length : BOARD_HEADING_OFFSETS.length
    for (let index = 0; index < boardCount; index++) {
      const bottom = FIRST_BOARD_BOTTOM - index * BOARD_STEP
      const boardHeading = options?.headings?.[index] ?? headingDegrees + BOARD_HEADING_OFFSETS[index]
      const boardSpace = localSpace(point, boardHeading)
      polygonBoard(structure, boardSpace, signBoardOutline(), bottom, bottom + BOARD_HEIGHT, SIGN_BOARDS[index % SIGN_BOARDS.length])
      if (options) addBoardLabels(options.labels, boardSpace, options.texts[index], bottom)
    }
  })
}

export function addFlagPole(structure: TriangleSoup, point: UnitPoint) {
  asEntity('flagPole', () => {
    recordSolid('flagPole', frameAt(point, 0.08, 0.08))
    const space = localSpace(point, 0)
    lathe(structure, point, [{ radius: 0.06, height: 0 }, { radius: 0.035, height: 3.2 }], 6, POLE_WHITE)
    dome(structure, point, 0.07, 3.2, POLE_GOLD)
    const flagTop = 3.05
    const flagBottom = 2.55
    const hoist = 0.05
    const flagWidth = 0.8
    box(structure, space, { along: hoist + flagWidth / 2, across: 0, halfLength: flagWidth / 2, halfWidth: 0.01, bottom: flagBottom, top: flagTop }, FLAG_BLUE)
    box(structure, space, { along: hoist + 0.3, across: 0, halfLength: 0.05, halfWidth: 0.014, bottom: flagBottom, top: flagTop }, FLAG_YELLOW)
    box(structure, space, { along: hoist + flagWidth / 2, across: 0, halfLength: flagWidth / 2, halfWidth: 0.014, bottom: (flagTop + flagBottom) / 2 - 0.05, top: (flagTop + flagBottom) / 2 + 0.05 }, FLAG_YELLOW)
  })
}

export function addCrates(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  asEntity('crates', () => {
    recordSolid('crates', frameAt(point, 0.45, 0.22, headingDegrees))
    const space = localSpace(point, headingDegrees)
    const crates = [
      { along: -0.2, across: 0, bottom: 0, turn: 0 },
      { along: 0.24, across: 0.04, bottom: 0, turn: 0 },
      { along: 0, across: 0.02, bottom: 0.34, turn: 14 },
    ]
    for (const crate of crates) {
      const crateSpace = localSpace(space.point(crate.along, crate.across), headingDegrees + crate.turn)
      box(structure, crateSpace, { along: 0, across: 0, halfLength: 0.2, halfWidth: 0.17, bottom: crate.bottom, top: crate.bottom + 0.34 }, CRATE_WOOD)
      box(structure, crateSpace, { along: 0, across: 0, halfLength: 0.205, halfWidth: 0.175, bottom: crate.bottom + 0.12, top: crate.bottom + 0.2 }, CRATE_BAND)
    }
    FRUIT_COLORS.forEach((color, index) => dome(structure, space.point(-0.1 + index * 0.1, 0), 0.07, 0.68, color))
  })
}

function barrelRadiusAt(height: number) {
  return 0.15 + 0.07 * Math.sin((Math.PI * height) / BARREL_HEIGHT)
}

function barrelProfile(bottom: number, top: number, extraRadius: number) {
  return [bottom, top].map((height) => ({ radius: barrelRadiusAt(height) + extraRadius, height }))
}

export function addBarrel(structure: TriangleSoup, point: UnitPoint) {
  asEntity('barrel', () => {
    recordSolid('barrel', frameAt(point, 0.16, 0.16))
    const staveHeights = [0, 0.13, 0.26, 0.39, BARREL_HEIGHT]
    lathe(structure, point, staveHeights.map((height) => ({ radius: barrelRadiusAt(height), height })), 8, BARREL_WOOD)
    lathe(structure, point, [{ radius: barrelRadiusAt(BARREL_HEIGHT), height: BARREL_HEIGHT }, { radius: 0, height: BARREL_HEIGHT }], 8, BARREL_HOOP)
    for (const [bottom, top] of [[0.08, 0.13], [0.39, 0.44]]) lathe(structure, point, barrelProfile(bottom, top, 0.012), 8, BARREL_HOOP)
  })
}
