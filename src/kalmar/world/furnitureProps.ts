import { asEntity } from './sceneEntities'
import { Color, Vector3 } from 'three'
import { lathe } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { frameAt } from './decor'
import { addFlower } from './flowers'
import { addFaceLabel } from './signLabels'
import { recordSolid } from './solidFootprints'
import type { SignLabel } from './pocketKit'
import { box, dome, doubleSidedQuad, localSpace, polygonBoard, rod, rodPath, seedFromPoint, wavyFlag, type LocalSpace } from './propShapes'

const PLANTER_WOOD = new Color('#9a6b45')
const PLANTER_GROOVE = new Color('#7d5535')
const PLANTER_RIM = new Color('#b07c50')
const PLANTER_SOIL = new Color('#5e4630')
const PLANTER_LEAVES = [new Color('#58a65c'), new Color('#4a9450'), new Color('#67b464')]
const BIKE_COLORS = ['#e5484d', '#3b8ed0', '#f2b630', '#4fb286', '#e07fb0', '#2f3a40'].map((hex) => new Color(hex))
const TYRE = new Color('#2b2d33')
const RIM = new Color('#c9ccd1')
const SADDLE = new Color('#6b3f26')
const GRIP = new Color('#5a3a26')
const BASKET = new Color('#c9a56a')
const BASKET_RIM = new Color('#9a7543')
const CHAIN_GUARD = new Color('#2f3338')
const BIKE_LAMP = new Color('#f4f1e8')
const POLE_WHITE = new Color('#f4f1e8')
const POLE_GOLD = new Color('#f2c14e')
const PLINTH_STONE = new Color('#b9b4a8')
const HALYARD = new Color('#8a8f96')
const FLAG_BLUE = new Color('#006aa7')
const FLAG_YELLOW = new Color('#fecc00')
const SIGN_WOOD = new Color('#6b4a33')
const SIGN_STONE = new Color('#a39a8a')
const SIGN_BORDER = new Color('#4a3424')
const SIGN_BOARDS = ['#f2c14e', '#f4f1e8'].map((hex) => new Color(hex))
const BOARD_LENGTH = 0.55
const BOARD_HEIGHT = 0.2
const BOARD_HALF_THICKNESS = 0.02
const BORDER_MARGIN = 0.018
const FIRST_BOARD_BOTTOM = 1.42
const BOARD_STEP = 0.26
const BOARD_HEADING_OFFSETS = [0, 160]
const CRATE_WOOD = new Color('#c68f55')
const CRATE_SLAT = new Color('#d6a066')
const CRATE_INSIDE = new Color('#6e4a2c')
const FRUIT_COLORS = ['#d9453d', '#f2a33a', '#7bbf5a', '#c23a35'].map((hex) => new Color(hex))
const BARREL_WOOD = new Color('#a06b3f')
const BARREL_LID = new Color('#8a5a33')
const BARREL_HOOP = new Color('#3f4a52')
const PAVING_CLEARANCE = 0.065
const WHEEL_SEGMENTS = 12
const WHEEL_RADIUS = 0.2
const SPOKE_COUNT = 8
const BARREL_HEIGHT = 0.52
const BARREL_SIDES = 10
const SWEDISH_COLUMNS = [0, 0.16, 0.3125, 0.4375, 0.6, 0.75, 0.88, 1]
const SWEDISH_ROWS = [0, 0.4, 0.6, 1]

function addPlanterBox(structure: TriangleSoup, space: LocalSpace) {
  box(structure, space, { along: 0, across: 0, halfLength: 0.335, halfWidth: 0.145, bottom: 0.02, top: 0.27 }, PLANTER_WOOD, PLANTER_SOIL)
  for (const bottom of [0.1, 0.18])
    box(structure, space, { along: 0, across: 0, halfLength: 0.34, halfWidth: 0.15, bottom, top: bottom + 0.012 }, PLANTER_GROOVE)
  for (const along of [-0.325, 0.325]) {
    for (const across of [-0.135, 0.135]) box(structure, space, { along, across, halfLength: 0.035, halfWidth: 0.035, bottom: 0, top: 0.3 }, PLANTER_GROOVE)
  }
  for (const side of [-1, 1]) {
    box(structure, space, { along: 0, across: side * 0.15, halfLength: 0.36, halfWidth: 0.02, bottom: 0.27, top: 0.3 }, PLANTER_RIM)
    box(structure, space, { along: side * 0.34, across: 0, halfLength: 0.02, halfWidth: 0.13, bottom: 0.27, top: 0.3 }, PLANTER_RIM)
  }
}

function addTrailingLeaves(structure: TriangleSoup, space: LocalSpace, seed: number) {
  for (let leaf = 0; leaf < 6; leaf++) {
    const along = -0.27 + leaf * 0.11
    const side = (seed + leaf) % 2 === 0 ? 1 : -1
    const length = 0.08 + ((seed + leaf * 3) % 4) * 0.025
    const top = space.position(along, side * 0.17, 0.3)
    const tip = space.position(along + 0.02, side * 0.185, 0.3 - length)
    const left = space.position(along - 0.035, side * 0.175, 0.3 - length * 0.45)
    const right = space.position(along + 0.04, side * 0.18, 0.3 - length * 0.5)
    doubleSidedQuad(structure, [top, left, tip, right], PLANTER_LEAVES[leaf % PLANTER_LEAVES.length])
  }
}

export function addPlanter(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  asEntity('planter', () => {
    recordSolid('planter', frameAt(point, 0.36, 0.17, headingDegrees))
    const space = localSpace(point, headingDegrees)
    const seed = seedFromPoint(point)
    addPlanterBox(structure, space)
    ;[-0.22, -0.07, 0.08, 0.23].forEach((along, index) => {
      const across = index % 2 === 0 ? 0.04 : -0.04
      dome(structure, space.point(along, across), 0.1, 0.24, PLANTER_LEAVES[(seed + index) % PLANTER_LEAVES.length], 7)
    })
    ;[-0.26, -0.14, -0.02, 0.1, 0.22].forEach((along, index) => {
      const across = index % 2 === 0 ? -0.05 : 0.06
      addFlower(structure, space.point(along, across), 0.28, seed * 31 + index)
    })
    addTrailingLeaves(structure, space, seed)
  })
}

function wheelPoint(space: LocalSpace, centreAlong: number, radius: number, angle: number, across = 0) {
  return space.position(centreAlong + Math.cos(angle) * radius, across, WHEEL_RADIUS + Math.sin(angle) * radius)
}

interface WheelArc {
  centreAlong: number
  radius: number
  startAngle: number
  sweep: number
  halfDepth: number
  thickness: number
}

function addArcBand(structure: TriangleSoup, space: LocalSpace, arc: WheelArc, color: Color) {
  const segmentCount = Math.max(3, Math.round((arc.sweep / (Math.PI * 2)) * WHEEL_SEGMENTS))
  const station = (step: number) => {
    const angle = arc.startAngle + (step / segmentCount) * arc.sweep
    const at = (radius: number, across: number) => wheelPoint(space, arc.centreAlong, radius, angle, across)
    const [outer, inner] = [arc.radius + arc.thickness / 2, arc.radius - arc.thickness / 2]
    return {
      outerNear: at(outer, -arc.halfDepth),
      outerFar: at(outer, arc.halfDepth),
      innerNear: at(inner, -arc.halfDepth),
      innerFar: at(inner, arc.halfDepth),
      hub: at(0, 0),
    }
  }
  const across = space.position(0, 1, 0).sub(space.position(0, 0, 0))
  for (let step = 0; step < segmentCount; step++) {
    const [from, to] = [station(step), station(step + 1)]
    const outward = from.outerNear.clone().add(to.outerNear).multiplyScalar(0.5).sub(from.hub)
    const faces: [Vector3[], Vector3][] = [
      [[from.outerNear, to.outerNear, to.outerFar, from.outerFar], outward],
      [[from.innerNear, to.innerNear, to.innerFar, from.innerFar], outward.clone().negate()],
      [[from.outerFar, to.outerFar, to.innerFar, from.innerFar], across],
      [[from.outerNear, to.outerNear, to.innerNear, from.innerNear], across.clone().negate()],
    ]
    for (const [[a, b, c, d], facing] of faces) {
      structure.addFacingTriangle(a, b, c, facing, color)
      structure.addFacingTriangle(a, c, d, facing, color)
    }
  }
}

function addWheel(structure: TriangleSoup, space: LocalSpace, centreAlong: number) {
  const fullCircle = { centreAlong, startAngle: 0, sweep: Math.PI * 2 }
  addArcBand(structure, space, { ...fullCircle, radius: WHEEL_RADIUS - 0.015, halfDepth: 0.02, thickness: 0.035 }, TYRE)
  addArcBand(structure, space, { ...fullCircle, radius: WHEEL_RADIUS - 0.04, halfDepth: 0.012, thickness: 0.016 }, RIM)
  for (let spoke = 0; spoke < SPOKE_COUNT; spoke++) {
    const angle = (spoke / SPOKE_COUNT) * Math.PI * 2
    rod(
      structure,
      wheelPoint(space, centreAlong, 0.015, angle, spoke % 2 === 0 ? 0.015 : -0.015),
      wheelPoint(space, centreAlong, WHEEL_RADIUS - 0.045, angle + 0.3),
      0.0035,
      RIM,
      3,
    )
  }
  rod(structure, wheelPoint(space, centreAlong, 0, 0, -0.03), wheelPoint(space, centreAlong, 0, 0, 0.03), 0.018, RIM, 5)
}

function addMudguard(structure: TriangleSoup, space: LocalSpace, centreAlong: number, startAngle: number, color: Color) {
  addArcBand(structure, space, { centreAlong, radius: WHEEL_RADIUS + 0.02, startAngle, sweep: Math.PI * 0.75, halfDepth: 0.03, thickness: 0.012 }, color)
}

function addBikeFrame(structure: TriangleSoup, space: LocalSpace, color: Color) {
  const at = (along: number, height: number, across = 0) => space.position(along, across, height)
  const [rearHub, bottomBracket, seatTop, headTop, headBottom] = [at(-0.3, WHEEL_RADIUS), at(-0.02, 0.17), at(-0.1, 0.46), at(0.2, 0.5), at(0.22, 0.4)]
  rodPath(structure, [headBottom, at(0.12, 0.3), at(0.03, 0.2), bottomBracket], 0.02, color, 5)
  rodPath(structure, [at(0.2, 0.46), at(0.08, 0.36), at(-0.03, 0.27), at(-0.07, 0.33)], 0.016, color, 5)
  rod(structure, bottomBracket, seatTop, 0.019, color, 5)
  for (const across of [-0.025, 0.025]) {
    rod(structure, at(-0.3, WHEEL_RADIUS, across), at(-0.02, 0.17, across * 0.5), 0.011, color, 4)
    rod(structure, at(-0.3, WHEEL_RADIUS, across), at(-0.09, 0.44, across * 0.4), 0.011, color, 4)
    rod(structure, at(0.3, WHEEL_RADIUS, across), at(0.22, 0.4, across * 0.6), 0.012, color, 4)
  }
  rod(structure, headBottom, headTop, 0.024, color, 6)
  return { rearHub, bottomBracket, seatTop, headTop }
}

function addDrivetrain(structure: TriangleSoup, space: LocalSpace) {
  const at = (along: number, height: number, across = 0) => space.position(along, across, height)
  box(structure, space, { along: -0.15, across: 0.04, halfLength: 0.13, halfWidth: 0.006, bottom: 0.17, top: 0.22 }, CHAIN_GUARD)
  for (const side of [-1, 1]) {
    const pedal = at(-0.02 + side * 0.06, 0.17 - side * 0.07, side * 0.07)
    rod(structure, at(-0.02, 0.17, side * 0.045), pedal, 0.008, RIM, 3)
    rod(structure, pedal.clone().add(at(0, 0, side * 0.04).sub(at(0, 0, 0))), pedal, 0.016, TYRE, 4)
  }
}

function addSaddleAndBars(structure: TriangleSoup, space: LocalSpace, headTop: Vector3) {
  const at = (along: number, height: number, across = 0) => space.position(along, across, height)
  rod(structure, at(-0.1, 0.46), at(-0.115, 0.52), 0.011, RIM, 4)
  polygonBoard(
    structure,
    space,
    [
      [-0.2, -0.055],
      [-0.1, -0.05],
      [-0.02, -0.02],
      [-0.02, 0.02],
      [-0.1, 0.05],
      [-0.2, 0.055],
    ],
    0.52,
    0.56,
    SADDLE,
  )
  rod(structure, headTop, at(0.21, 0.6), 0.013, RIM, 4)
  for (const side of [-1, 1]) {
    rodPath(structure, [at(0.21, 0.6), at(0.19, 0.6, side * 0.12), at(0.12, 0.59, side * 0.16)], 0.011, RIM, 4)
    rod(structure, at(0.12, 0.59, side * 0.16), at(0.06, 0.585, side * 0.165), 0.017, GRIP, 4)
  }
}

function addBasket(structure: TriangleSoup, space: LocalSpace) {
  box(structure, space, { along: 0.37, across: 0, halfLength: 0.065, halfWidth: 0.09, bottom: 0.42, top: 0.43 }, BASKET_RIM)
  for (const side of [-1, 1]) {
    box(structure, space, { along: 0.37, across: side * 0.088, halfLength: 0.065, halfWidth: 0.006, bottom: 0.43, top: 0.53 }, BASKET)
    box(structure, space, { along: 0.37 + side * 0.063, across: 0, halfLength: 0.006, halfWidth: 0.09, bottom: 0.43, top: 0.53 }, BASKET)
  }
  for (const side of [-1, 1])
    box(structure, space, { along: 0.37, across: side * 0.09, halfLength: 0.07, halfWidth: 0.008, bottom: 0.53, top: 0.55 }, BASKET_RIM)
  for (const side of [-1, 1])
    box(structure, space, { along: 0.37 + side * 0.066, across: 0, halfLength: 0.008, halfWidth: 0.095, bottom: 0.53, top: 0.55 }, BASKET_RIM)
}

function addRearRack(structure: TriangleSoup, space: LocalSpace, color: Color) {
  const at = (along: number, height: number, across = 0) => space.position(along, across, height)
  for (const across of [-0.045, 0.045]) {
    rod(structure, at(-0.42, 0.44, across), at(-0.14, 0.44, across), 0.008, color, 3)
    rod(structure, at(-0.36, 0.44, across), at(-0.3, WHEEL_RADIUS, across), 0.007, color, 3)
  }
  rod(structure, at(-0.42, 0.44, -0.045), at(-0.42, 0.44, 0.045), 0.008, color, 3)
  box(structure, space, { along: -0.43, across: 0, halfLength: 0.01, halfWidth: 0.025, bottom: 0.4, top: 0.43 }, FRUIT_COLORS[0])
}

export function addBike(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  asEntity('bike', () => {
    recordSolid('bike', frameAt(point, 0.42, 0.06, headingDegrees))
    const space = localSpace(point, headingDegrees, PAVING_CLEARANCE)
    const frameColor = BIKE_COLORS[seedFromPoint(point) % BIKE_COLORS.length]
    addWheel(structure, space, -0.3)
    addWheel(structure, space, 0.3)
    addMudguard(structure, space, -0.3, Math.PI * 0.2, frameColor)
    addMudguard(structure, space, 0.3, Math.PI * 0.15, frameColor)
    const { headTop } = addBikeFrame(structure, space, frameColor)
    addDrivetrain(structure, space)
    addSaddleAndBars(structure, space, headTop)
    addBasket(structure, space)
    addRearRack(structure, space, frameColor)
    box(structure, space, { along: 0.26, across: 0, halfLength: 0.025, halfWidth: 0.025, bottom: 0.45, top: 0.49 }, BIKE_LAMP)
    rod(structure, space.position(-0.24, 0.03, 0.16), space.position(-0.2, 0.08, 0), 0.008, CHAIN_GUARD, 3)
  })
}

export interface SignpostOptions {
  labels: SignLabel[]
  texts: string[]
  headings?: number[]
}

function signBoardOutline(margin = 0): [number, number][] {
  return [
    [-0.05 - margin, -BOARD_HALF_THICKNESS],
    [BOARD_LENGTH, -BOARD_HALF_THICKNESS],
    [BOARD_LENGTH + 0.09 + margin * 1.4, 0],
    [BOARD_LENGTH, BOARD_HALF_THICKNESS],
    [-0.05 - margin, BOARD_HALF_THICKNESS],
  ]
}

function signBorderOutline(): [number, number][] {
  return signBoardOutline(BORDER_MARGIN).map(([along, across]) => [along, across * 0.6])
}

function addBoardLabels(labels: SignLabel[], boardSpace: LocalSpace, text: string, bottom: number) {
  for (const side of [1, -1]) {
    addFaceLabel(labels, boardSpace, {
      text,
      along: BOARD_LENGTH / 2,
      across: side * BOARD_HALF_THICKNESS,
      height: bottom + BOARD_HEIGHT / 2,
      faceAlong: 0,
      faceAcross: side,
      width: BOARD_LENGTH - 0.1,
      style: 'board',
    })
  }
}

function addSignBoard(structure: TriangleSoup, boardSpace: LocalSpace, bottom: number, color: Color) {
  polygonBoard(structure, boardSpace, signBorderOutline(), bottom - BORDER_MARGIN, bottom + BOARD_HEIGHT + BORDER_MARGIN, SIGN_BORDER)
  polygonBoard(structure, boardSpace, signBoardOutline(), bottom, bottom + BOARD_HEIGHT, color)
}

export function addSignpost(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0, options?: SignpostOptions) {
  asEntity('signpost', () => {
    recordSolid('signpost', frameAt(point, 0.1, 0.1, headingDegrees))
    lathe(
      structure,
      point,
      [
        { radius: 0.1, height: 0 },
        { radius: 0.1, height: 0.06 },
        { radius: 0.08, height: 0.12 },
      ],
      6,
      SIGN_STONE,
      Math.PI / 6,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.045, height: 0.1 },
        { radius: 0.04, height: 1.7 },
        { radius: 0.055, height: 1.72 },
        { radius: 0.055, height: 1.75 },
        { radius: 0, height: 1.84 },
      ],
      4,
      SIGN_WOOD,
      Math.PI / 4,
    )
    const boardCount = options ? options.texts.length : BOARD_HEADING_OFFSETS.length
    for (let index = 0; index < boardCount; index++) {
      const bottom = FIRST_BOARD_BOTTOM - index * BOARD_STEP
      const boardHeading = options?.headings?.[index] ?? headingDegrees + BOARD_HEADING_OFFSETS[index]
      const boardSpace = localSpace(point, boardHeading)
      addSignBoard(structure, boardSpace, bottom, SIGN_BOARDS[index % SIGN_BOARDS.length])
      if (options) addBoardLabels(options.labels, boardSpace, options.texts[index], bottom)
    }
  })
}

function swedishFlagColor(column: number, row: number) {
  if (column === 2 || row === 1) return FLAG_YELLOW
  return FLAG_BLUE
}

export function addFlagPole(structure: TriangleSoup, point: UnitPoint) {
  asEntity('flagPole', () => {
    recordSolid('flagPole', frameAt(point, 0.08, 0.08))
    const space = localSpace(point, 0)
    lathe(
      structure,
      point,
      [
        { radius: 0.08, height: 0 },
        { radius: 0.08, height: 0.08 },
        { radius: 0.06, height: 0.1 },
      ],
      4,
      PLINTH_STONE,
      Math.PI / 4,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.05, height: 0.1 },
        { radius: 0.03, height: 3.2 },
        { radius: 0.04, height: 3.22 },
        { radius: 0.04, height: 3.25 },
      ],
      7,
      POLE_WHITE,
    )
    lathe(
      structure,
      point,
      [
        { radius: 0.02, height: 3.25 },
        { radius: 0.055, height: 3.28 },
        { radius: 0.065, height: 3.33 },
        { radius: 0.05, height: 3.38 },
        { radius: 0, height: 3.41 },
      ],
      7,
      POLE_GOLD,
    )
    const flagTop = 3.05
    const flagHeight = 0.5
    rod(structure, space.position(0.035, 0, 3.24), space.position(0.035, 0, 1.05), 0.006, HALYARD, 3)
    box(structure, space, { along: 0.045, across: 0, halfLength: 0.012, halfWidth: 0.03, bottom: 1.0, top: 1.06 }, HALYARD)
    const up = space
      .position(0, 0, 1)
      .sub(space.position(0, 0, 0))
      .normalize()
    const cloth = {
      hoist: space.position(0.04, 0, flagTop - flagHeight),
      outward: space
        .position(1, 0, 0)
        .sub(space.position(0, 0, 0))
        .normalize(),
      sideways: space
        .position(0, 1, 0)
        .sub(space.position(0, 0, 0))
        .normalize(),
      up,
      width: 0.8,
      height: flagHeight,
    }
    wavyFlag(structure, cloth, SWEDISH_COLUMNS, SWEDISH_ROWS, swedishFlagColor)
  })
}

function addCrateSlats(structure: TriangleSoup, crateSpace: LocalSpace, bottom: number) {
  for (const slatBottom of [0.03, 0.13, 0.23]) {
    for (const side of [-1, 1]) {
      box(
        structure,
        crateSpace,
        { along: 0, across: side * 0.168, halfLength: 0.18, halfWidth: 0.006, bottom: bottom + slatBottom, top: bottom + slatBottom + 0.075 },
        CRATE_SLAT,
      )
      box(
        structure,
        crateSpace,
        { along: side * 0.198, across: 0, halfLength: 0.006, halfWidth: 0.15, bottom: bottom + slatBottom, top: bottom + slatBottom + 0.075 },
        CRATE_SLAT,
      )
    }
  }
  for (const along of [-0.18, 0.18]) {
    for (const across of [-0.15, 0.15])
      box(structure, crateSpace, { along, across, halfLength: 0.022, halfWidth: 0.022, bottom, top: bottom + 0.34 }, CRATE_WOOD)
  }
}

function addFruitHeap(structure: TriangleSoup, crateSpace: LocalSpace, top: number, seed: number) {
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 4; column++) {
      const isRaised = row === 1 && (column === 1 || column === 2)
      const along = -0.13 + column * 0.087
      const across = -0.09 + row * 0.09
      dome(
        structure,
        crateSpace.point(along, across),
        0.05,
        top - 0.04 + (isRaised ? 0.03 : 0),
        FRUIT_COLORS[(seed + row * 4 + column) % FRUIT_COLORS.length],
        6,
      )
    }
  }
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
    crates.forEach((crate, index) => {
      const crateSpace = localSpace(space.point(crate.along, crate.across), headingDegrees + crate.turn)
      box(structure, crateSpace, { along: 0, across: 0, halfLength: 0.19, halfWidth: 0.16, bottom: crate.bottom, top: crate.bottom + 0.3 }, CRATE_INSIDE)
      addCrateSlats(structure, crateSpace, crate.bottom)
      if (index === crates.length - 1) addFruitHeap(structure, crateSpace, crate.bottom + 0.34, seedFromPoint(point))
    })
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
    const staveHeights = [0, 0.06, 0.13, 0.2, 0.26, 0.32, 0.39, 0.46, BARREL_HEIGHT]
    lathe(
      structure,
      point,
      staveHeights.map((height) => ({ radius: barrelRadiusAt(height), height })),
      BARREL_SIDES,
      BARREL_WOOD,
    )
    const rimRadius = barrelRadiusAt(BARREL_HEIGHT)
    lathe(
      structure,
      point,
      [
        { radius: rimRadius, height: BARREL_HEIGHT },
        { radius: rimRadius - 0.02, height: BARREL_HEIGHT },
        { radius: rimRadius - 0.02, height: BARREL_HEIGHT - 0.025 },
        { radius: 0, height: BARREL_HEIGHT - 0.025 },
      ],
      BARREL_SIDES,
      BARREL_LID,
    )
    for (const [bottom, top] of [
      [0.03, 0.06],
      [0.12, 0.16],
      [0.36, 0.4],
      [0.46, 0.49],
    ])
      lathe(structure, point, barrelProfile(bottom, top, 0.01), BARREL_SIDES, BARREL_HOOP)
    const space = localSpace(point, 0)
    lathe(
      structure,
      space.point(0.06, 0.03),
      [
        { radius: 0.022, height: BARREL_HEIGHT - 0.025 },
        { radius: 0.022, height: BARREL_HEIGHT },
        { radius: 0, height: BARREL_HEIGHT + 0.005 },
      ],
      5,
      BARREL_HOOP,
    )
  })
}
