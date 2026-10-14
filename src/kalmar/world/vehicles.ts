import { asEntity } from './sceneEntities'
import { Color } from 'three'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { box, loft, localSpace, type LocalSpace } from './propShapes'
import { frameAt } from './decor'
import { recordSolid } from './solidFootprints'
import { addOutlineCap, addOutlineWalls, addWheelRows, GLASS_COLOR, HEADLIGHT_COLOR, offsetOutline, roundedOutline, TAIL_LIGHT_COLOR, TRIM_COLOR } from './vehicleShapes'

export type CarStyle = 'hatchback' | 'estate' | 'taxi'

const AMBULANCE_WHITE = new Color('#f7f7f2')
const AMBULANCE_LIGHT_BAR_COLOR = new Color('#3a7bd5')
const TAXI_SIGN_COLOR = new Color('#f2c744')
const BATTENBURG_YELLOW = new Color('#f2d13a')
const BATTENBURG_GREEN = new Color('#2f9a54')
const BATTENBURG_COLORS = [BATTENBURG_YELLOW, BATTENBURG_GREEN]

const CAR_HALF_LENGTH = 0.8
const CAR_HALF_WIDTH = 0.38
const CAR_CORNER_RADIUS = 0.12
const CAR_BODY_BOTTOM = 0.12
const CAR_BODY_TOP = 0.42
const CAR_CABIN_TOP = 0.76
const CAR_ROOF_THICKNESS = 0.03
const CAR_WHEEL_RADIUS = 0.15
const CAR_WHEEL_WIDTH = 0.1
const CAR_WHEEL_POSITIONS = [0.5, -0.5]
const CAR_WHEEL_ACROSS = 0.33
const CAR_CABIN_LOWER_HALF_LENGTH = 0.48
const CAR_CABIN_LOWER_HALF_WIDTH = 0.34
const CAR_CABIN_LOWER_RADIUS = 0.1
const CAR_CABIN_LOWER_OFFSET = -0.08
const CAR_CABIN_TOP_HALF_WIDTH = 0.28
const CAR_CABIN_TOP_RADIUS = 0.08
const CAR_CABIN_TOP_HALF_LENGTH: Record<CarStyle, number> = { hatchback: 0.18, taxi: 0.18, estate: 0.22 }
const CAR_CABIN_TOP_OFFSET: Record<CarStyle, number> = { hatchback: -0.12, taxi: -0.12, estate: -0.18 }
const CAR_BUMPER_HALF_LENGTH = 0.03
const CAR_BUMPER_HALF_WIDTH = 0.36
const CAR_BUMPER_BOTTOM = 0.14
const CAR_BUMPER_TOP = 0.24
const CAR_LIGHT_HALF_LENGTH = 0.01
const CAR_LIGHT_HALF_WIDTH = 0.03
const CAR_LIGHT_BOTTOM = 0.28
const CAR_LIGHT_TOP = 0.33
const CAR_LIGHT_ACROSS = 0.27
const CAR_LIGHT_ALONG = 0.81
const TAXI_SIGN_HALF_LENGTH = 0.12
const TAXI_SIGN_HALF_WIDTH = 0.07
const TAXI_SIGN_HEIGHT = 0.08

function carCabinTopOutline(style: CarStyle): UnitPoint[] {
  const outline = roundedOutline(CAR_CABIN_TOP_HALF_LENGTH[style], CAR_CABIN_TOP_HALF_WIDTH, CAR_CABIN_TOP_RADIUS)
  return offsetOutline(outline, CAR_CABIN_TOP_OFFSET[style])
}

function addCarBody(structure: TriangleSoup, space: LocalSpace, bodyColor: Color) {
  const outline = roundedOutline(CAR_HALF_LENGTH, CAR_HALF_WIDTH, CAR_CORNER_RADIUS)
  addOutlineWalls(structure, space, outline, CAR_BODY_BOTTOM, CAR_BODY_TOP, bodyColor)
  addOutlineCap(structure, space, outline, CAR_BODY_TOP, bodyColor)
  addOutlineCap(structure, space, outline, CAR_BODY_BOTTOM, TRIM_COLOR)
}

function addCarCabin(structure: TriangleSoup, space: LocalSpace, bodyColor: Color, style: CarStyle) {
  const lowerOutline = offsetOutline(roundedOutline(CAR_CABIN_LOWER_HALF_LENGTH, CAR_CABIN_LOWER_HALF_WIDTH, CAR_CABIN_LOWER_RADIUS), CAR_CABIN_LOWER_OFFSET)
  const upperOutline = carCabinTopOutline(style)
  loft(structure, space, { outline: lowerOutline, height: CAR_BODY_TOP }, { outline: upperOutline, height: CAR_CABIN_TOP }, GLASS_COLOR)
  addOutlineCap(structure, space, upperOutline, CAR_CABIN_TOP, bodyColor)
  addOutlineWalls(structure, space, upperOutline, CAR_CABIN_TOP, CAR_CABIN_TOP + CAR_ROOF_THICKNESS, bodyColor)
  addOutlineCap(structure, space, upperOutline, CAR_CABIN_TOP + CAR_ROOF_THICKNESS, bodyColor)
}

function addCarBumpers(structure: TriangleSoup, space: LocalSpace) {
  for (const along of [CAR_HALF_LENGTH + CAR_BUMPER_HALF_LENGTH, -(CAR_HALF_LENGTH + CAR_BUMPER_HALF_LENGTH)]) {
    box(structure, space, { along, across: 0, halfLength: CAR_BUMPER_HALF_LENGTH, halfWidth: CAR_BUMPER_HALF_WIDTH, bottom: CAR_BUMPER_BOTTOM, top: CAR_BUMPER_TOP }, TRIM_COLOR)
  }
}

function addCarLight(structure: TriangleSoup, space: LocalSpace, along: number, across: number, color: Color) {
  box(structure, space, { along, across, halfLength: CAR_LIGHT_HALF_LENGTH, halfWidth: CAR_LIGHT_HALF_WIDTH, bottom: CAR_LIGHT_BOTTOM, top: CAR_LIGHT_TOP }, color)
}

function addCarLights(structure: TriangleSoup, space: LocalSpace) {
  for (const across of [CAR_LIGHT_ACROSS, -CAR_LIGHT_ACROSS]) {
    addCarLight(structure, space, CAR_LIGHT_ALONG, across, HEADLIGHT_COLOR)
    addCarLight(structure, space, -CAR_LIGHT_ALONG, across, TAIL_LIGHT_COLOR)
  }
}

function addTaxiSign(structure: TriangleSoup, space: LocalSpace, style: CarStyle) {
  if (style !== 'taxi') return
  const bottom = CAR_CABIN_TOP + CAR_ROOF_THICKNESS
  box(structure, space, { along: CAR_CABIN_TOP_OFFSET.taxi, across: 0, halfLength: TAXI_SIGN_HALF_LENGTH, halfWidth: TAXI_SIGN_HALF_WIDTH, bottom, top: bottom + TAXI_SIGN_HEIGHT }, TAXI_SIGN_COLOR)
}

export function addCar(structure: TriangleSoup, point: UnitPoint, headingDegrees: number, bodyColor: Color, style: CarStyle = 'hatchback') {
  asEntity('car', () => {
    recordSolid('car', frameAt(point, 0.8, 0.38, headingDegrees))
    const space = localSpace(point, headingDegrees)
    addWheelRows(structure, space, CAR_WHEEL_POSITIONS, [CAR_WHEEL_ACROSS, -CAR_WHEEL_ACROSS], CAR_WHEEL_RADIUS, CAR_WHEEL_WIDTH)
    addCarBody(structure, space, bodyColor)
    addCarCabin(structure, space, bodyColor, style)
    addCarBumpers(structure, space)
    addCarLights(structure, space)
    addTaxiSign(structure, space, style)
  })
}

const AMBULANCE_HALF_WIDTH = 0.42
const AMBULANCE_CORNER_RADIUS = 0.1
const AMBULANCE_FLOOR = 0.25
const AMBULANCE_UNDERBODY_BOTTOM = 0.16
const AMBULANCE_UNDERBODY_HALF_LENGTH = 0.9
const AMBULANCE_UNDERBODY_HALF_WIDTH = 0.38
const AMBULANCE_BOX_HALF_LENGTH = 0.65
const AMBULANCE_BOX_OFFSET = -0.3
const AMBULANCE_BOX_ROOF = 1.15
const AMBULANCE_CAB_HALF_LENGTH = 0.3
const AMBULANCE_CAB_HALF_WIDTH = 0.4
const AMBULANCE_CAB_OFFSET = 0.65
const AMBULANCE_CAB_ROOF = 0.95
const AMBULANCE_CAB_WINDOW_BOTTOM = 0.6
const AMBULANCE_CAB_WINDOW_TOP = 0.88
const AMBULANCE_CAB_WINDOW_PROUD = 0.01
const AMBULANCE_WHEEL_RADIUS = 0.16
const AMBULANCE_WHEEL_WIDTH = 0.12
const AMBULANCE_WHEEL_POSITIONS = [0.62, -0.6]
const AMBULANCE_WHEEL_ACROSS = 0.36
const AMBULANCE_LIGHT_BAR_HALF_LENGTH = 0.06
const AMBULANCE_LIGHT_BAR_HALF_WIDTH = 0.18
const AMBULANCE_LIGHT_BAR_HEIGHT = 0.08
const BATTENBURG_SQUARE = 0.12
const BATTENBURG_COLUMN_COUNT = 9
const BATTENBURG_ROW_COUNT = 2
const BATTENBURG_BOTTOM = 0.45
const BATTENBURG_PROUD = 0.01

function addAmbulanceUnderbody(structure: TriangleSoup, space: LocalSpace) {
  const outline = roundedOutline(AMBULANCE_UNDERBODY_HALF_LENGTH, AMBULANCE_UNDERBODY_HALF_WIDTH, AMBULANCE_CORNER_RADIUS)
  addOutlineWalls(structure, space, outline, AMBULANCE_UNDERBODY_BOTTOM, AMBULANCE_FLOOR, TRIM_COLOR)
}

function addAmbulanceBoxBody(structure: TriangleSoup, space: LocalSpace) {
  const outline = offsetOutline(roundedOutline(AMBULANCE_BOX_HALF_LENGTH, AMBULANCE_HALF_WIDTH, AMBULANCE_CORNER_RADIUS), AMBULANCE_BOX_OFFSET)
  addOutlineWalls(structure, space, outline, AMBULANCE_FLOOR, AMBULANCE_BOX_ROOF, AMBULANCE_WHITE)
  addOutlineCap(structure, space, outline, AMBULANCE_BOX_ROOF, AMBULANCE_WHITE)
}

function addAmbulanceCabWindows(structure: TriangleSoup, space: LocalSpace) {
  for (const side of [1, -1]) {
    box(
      structure,
      space,
      {
        along: AMBULANCE_CAB_OFFSET,
        across: side * (AMBULANCE_CAB_HALF_WIDTH + AMBULANCE_CAB_WINDOW_PROUD),
        halfLength: AMBULANCE_CAB_HALF_LENGTH - AMBULANCE_CAB_WINDOW_PROUD,
        halfWidth: AMBULANCE_CAB_WINDOW_PROUD,
        bottom: AMBULANCE_CAB_WINDOW_BOTTOM,
        top: AMBULANCE_CAB_WINDOW_TOP,
      },
      GLASS_COLOR,
    )
  }
  box(
    structure,
    space,
    {
      along: AMBULANCE_CAB_OFFSET + AMBULANCE_CAB_HALF_LENGTH + AMBULANCE_CAB_WINDOW_PROUD,
      across: 0,
      halfLength: AMBULANCE_CAB_WINDOW_PROUD,
      halfWidth: AMBULANCE_CAB_HALF_WIDTH - AMBULANCE_CORNER_RADIUS,
      bottom: AMBULANCE_CAB_WINDOW_BOTTOM,
      top: AMBULANCE_CAB_WINDOW_TOP,
    },
    GLASS_COLOR,
  )
}

function addAmbulanceCab(structure: TriangleSoup, space: LocalSpace) {
  const outline = offsetOutline(roundedOutline(AMBULANCE_CAB_HALF_LENGTH, AMBULANCE_CAB_HALF_WIDTH, AMBULANCE_CORNER_RADIUS), AMBULANCE_CAB_OFFSET)
  addOutlineWalls(structure, space, outline, AMBULANCE_FLOOR, AMBULANCE_CAB_ROOF, AMBULANCE_WHITE)
  addOutlineCap(structure, space, outline, AMBULANCE_CAB_ROOF, AMBULANCE_WHITE)
  addAmbulanceCabWindows(structure, space)
}

function addBattenburgBand(structure: TriangleSoup, space: LocalSpace) {
  const bandLength = BATTENBURG_COLUMN_COUNT * BATTENBURG_SQUARE
  const firstAlong = AMBULANCE_BOX_OFFSET - bandLength / 2 + BATTENBURG_SQUARE / 2
  for (const side of [1, -1]) {
    for (let row = 0; row < BATTENBURG_ROW_COUNT; row++) {
      for (let column = 0; column < BATTENBURG_COLUMN_COUNT; column++) {
        box(
          structure,
          space,
          {
            along: firstAlong + column * BATTENBURG_SQUARE,
            across: side * (AMBULANCE_HALF_WIDTH + BATTENBURG_PROUD),
            halfLength: BATTENBURG_SQUARE / 2,
            halfWidth: BATTENBURG_PROUD,
            bottom: BATTENBURG_BOTTOM + row * BATTENBURG_SQUARE,
            top: BATTENBURG_BOTTOM + (row + 1) * BATTENBURG_SQUARE,
          },
          BATTENBURG_COLORS[(column + row) % BATTENBURG_COLORS.length],
        )
      }
    }
  }
}

function addAmbulanceLightBar(structure: TriangleSoup, space: LocalSpace) {
  box(
    structure,
    space,
    {
      along: AMBULANCE_CAB_OFFSET,
      across: 0,
      halfLength: AMBULANCE_LIGHT_BAR_HALF_LENGTH,
      halfWidth: AMBULANCE_LIGHT_BAR_HALF_WIDTH,
      bottom: AMBULANCE_CAB_ROOF,
      top: AMBULANCE_CAB_ROOF + AMBULANCE_LIGHT_BAR_HEIGHT,
    },
    AMBULANCE_LIGHT_BAR_COLOR,
  )
}

export function addAmbulance(structure: TriangleSoup, point: UnitPoint, headingDegrees: number) {
  asEntity('ambulance', () => {
    recordSolid('ambulance', frameAt(point, 0.95, 0.42, headingDegrees))
    const space = localSpace(point, headingDegrees)
    addWheelRows(structure, space, AMBULANCE_WHEEL_POSITIONS, [AMBULANCE_WHEEL_ACROSS, -AMBULANCE_WHEEL_ACROSS], AMBULANCE_WHEEL_RADIUS, AMBULANCE_WHEEL_WIDTH)
    addAmbulanceUnderbody(structure, space)
    addAmbulanceBoxBody(structure, space)
    addAmbulanceCab(structure, space)
    addBattenburgBand(structure, space)
    addAmbulanceLightBar(structure, space)
  })
}
