import { asEntity } from './sceneEntities'
import { Color, Vector3 } from 'three'
import { flatCap } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { box, loft, localSpace, scaledOutline, type LocalSpace } from './propShapes'
import { frameAt } from './decor'
import { recordSolid } from './solidFootprints'

export type CarStyle = 'hatchback' | 'estate' | 'taxi'

const WHEEL_SEGMENTS = 8
const TYRE_COLOR = new Color('#2b2f35')
const HUBCAP_COLOR = new Color('#c9cdd2')
const HUBCAP_PROUD = 0.005
const HUBCAP_RADIUS_SCALE = 0.6
const GLASS_COLOR = new Color('#5d86a8')
const TRIM_COLOR = new Color('#3a3d44')
const HEADLIGHT_COLOR = new Color('#fff3c4')
const TAIL_LIGHT_COLOR = new Color('#c8353a')
const AMBULANCE_WHITE = new Color('#f7f7f2')
const AMBULANCE_LIGHT_BAR_COLOR = new Color('#3a7bd5')
const BUS_SIGN_COLOR = new Color('#1f1f1f')
const BUS_SIGN_TEXT_COLOR = new Color('#f2a65a')
const TAXI_SIGN_COLOR = new Color('#f2c744')
const BATTENBURG_YELLOW = new Color('#f2d13a')
const BATTENBURG_GREEN = new Color('#2f9a54')
const BATTENBURG_COLORS = [BATTENBURG_YELLOW, BATTENBURG_GREEN]

function roundedOutline(halfLength: number, halfWidth: number, cornerRadius: number, cornerSegments = 2): UnitPoint[] {
  const cornerAlong = halfLength - cornerRadius
  const cornerAcross = halfWidth - cornerRadius
  const corners = [
    { along: cornerAlong, across: cornerAcross, baseDegrees: 0 },
    { along: -cornerAlong, across: cornerAcross, baseDegrees: 90 },
    { along: -cornerAlong, across: -cornerAcross, baseDegrees: 180 },
    { along: cornerAlong, across: -cornerAcross, baseDegrees: 270 },
  ]
  const points: UnitPoint[] = []
  for (const corner of corners) {
    for (let step = 0; step < cornerSegments; step++) {
      const radians = ((corner.baseDegrees + (90 / cornerSegments) * step) * Math.PI) / 180
      points.push([corner.along + Math.cos(radians) * cornerRadius, corner.across + Math.sin(radians) * cornerRadius])
    }
  }
  return points
}

function offsetOutline(outline: UnitPoint[], alongOffset: number): UnitPoint[] {
  return outline.map(([along, across]) => [along + alongOffset, across])
}

function addOutlineCap(structure: TriangleSoup, space: LocalSpace, outline: UnitPoint[], height: number, color: Color) {
  flatCap(structure, outline.map(([along, across]) => space.point(along, across)), height, color)
}

function addOutlineWalls(structure: TriangleSoup, space: LocalSpace, outline: UnitPoint[], bottom: number, top: number, color: Color) {
  loft(structure, space, { outline, height: bottom }, { outline, height: top }, color)
}

function addFacingQuad(structure: TriangleSoup, corners: Vector3[], reference: Vector3, color: Color) {
  const facing = corners.reduce((sum, corner) => sum.add(corner), new Vector3()).multiplyScalar(1 / corners.length).sub(reference)
  structure.addFacingTriangle(corners[0], corners[1], corners[2], facing, color)
  structure.addFacingTriangle(corners[0], corners[2], corners[3], facing, color)
}

function wheelRimPoint(space: LocalSpace, along: number, across: number, radius: number, halfWidth: number, side: number, segment: number): Vector3 {
  const radians = (segment * Math.PI * 2) / WHEEL_SEGMENTS
  return space.position(along + Math.cos(radians) * radius, across + side * halfWidth, radius + Math.sin(radians) * radius)
}

function addWheelTread(structure: TriangleSoup, space: LocalSpace, along: number, across: number, radius: number, halfWidth: number) {
  const axisCentre = space.position(along, across, radius)
  for (let segment = 0; segment < WHEEL_SEGMENTS; segment++) {
    const next = (segment + 1) % WHEEL_SEGMENTS
    addFacingQuad(
      structure,
      [
        wheelRimPoint(space, along, across, radius, halfWidth, -1, segment),
        wheelRimPoint(space, along, across, radius, halfWidth, -1, next),
        wheelRimPoint(space, along, across, radius, halfWidth, 1, next),
        wheelRimPoint(space, along, across, radius, halfWidth, 1, segment),
      ],
      axisCentre,
      TYRE_COLOR,
    )
  }
}

function addWheelFace(structure: TriangleSoup, space: LocalSpace, along: number, across: number, centreHeight: number, faceRadius: number, outwardSide: number, color: Color) {
  const centre = space.position(along, across, centreHeight)
  const outward = space.position(along, across + outwardSide, centreHeight).sub(centre)
  const rimPoint = (segment: number) => {
    const radians = (segment * Math.PI * 2) / WHEEL_SEGMENTS
    return space.position(along + Math.cos(radians) * faceRadius, across, centreHeight + Math.sin(radians) * faceRadius)
  }
  for (let segment = 0; segment < WHEEL_SEGMENTS; segment++) {
    structure.addFacingTriangle(centre, rimPoint(segment), rimPoint((segment + 1) % WHEEL_SEGMENTS), outward, color)
  }
}

function addWheel(structure: TriangleSoup, space: LocalSpace, along: number, across: number, radius: number, width: number) {
  const halfWidth = width / 2
  const outwardSide = across < 0 ? -1 : 1
  addWheelTread(structure, space, along, across, radius, halfWidth)
  addWheelFace(structure, space, along, across + outwardSide * halfWidth, radius, radius, outwardSide, TYRE_COLOR)
  addWheelFace(structure, space, along, across + outwardSide * (halfWidth + HUBCAP_PROUD), radius, radius * HUBCAP_RADIUS_SCALE, outwardSide, HUBCAP_COLOR)
}

function addWheelRows(structure: TriangleSoup, space: LocalSpace, alongPositions: number[], acrossPositions: number[], radius: number, width: number) {
  for (const along of alongPositions) {
    for (const across of acrossPositions) addWheel(structure, space, along, across, radius, width)
  }
}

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

const BUS_HALF_LENGTH = 1.3
const BUS_HALF_WIDTH = 0.45
const BUS_CORNER_RADIUS = 0.12
const BUS_FLOOR = 0.18
const BUS_ROOF = 1.2
const BUS_SKIRT_TOP = 0.3
const BUS_SKIRT_SCALE = 1.015
const BUS_WINDOW_BOTTOM = 0.62
const BUS_WINDOW_TOP = 1.0
const BUS_WINDOW_HALF_LENGTH = 1.05
const BUS_WINDOW_PROUD = 0.01
const BUS_WINDSCREEN_BOTTOM = 0.42
const BUS_WINDSCREEN_TOP = 1.02
const BUS_WINDSCREEN_HALF_WIDTH = 0.34
const BUS_WHEEL_RADIUS = 0.17
const BUS_WHEEL_WIDTH = 0.12
const BUS_WHEEL_POSITIONS = [-0.9, -0.45, 0.85]
const BUS_WHEEL_ACROSS = 0.4
const BUS_SIGN_BOTTOM = 1.04
const BUS_SIGN_TOP = 1.19
const BUS_SIGN_HALF_WIDTH = 0.3
const BUS_SIGN_PROUD = 0.02
const BUS_SIGN_TEXT_HALF_WIDTH = 0.25
const BUS_SIGN_TEXT_INSET = 0.03

function addBusBody(structure: TriangleSoup, space: LocalSpace, bodyColor: Color) {
  const outline = roundedOutline(BUS_HALF_LENGTH, BUS_HALF_WIDTH, BUS_CORNER_RADIUS)
  addOutlineWalls(structure, space, outline, BUS_FLOOR, BUS_ROOF, bodyColor)
  addOutlineCap(structure, space, outline, BUS_ROOF, bodyColor)
  addOutlineWalls(structure, space, scaledOutline(outline, BUS_SKIRT_SCALE, BUS_SKIRT_SCALE), BUS_FLOOR, BUS_SKIRT_TOP, TRIM_COLOR)
}

function addBusWindows(structure: TriangleSoup, space: LocalSpace) {
  for (const side of [1, -1]) {
    box(
      structure,
      space,
      {
        along: 0,
        across: side * (BUS_HALF_WIDTH + BUS_WINDOW_PROUD),
        halfLength: BUS_WINDOW_HALF_LENGTH,
        halfWidth: BUS_WINDOW_PROUD,
        bottom: BUS_WINDOW_BOTTOM,
        top: BUS_WINDOW_TOP,
      },
      GLASS_COLOR,
    )
  }
  box(
    structure,
    space,
    {
      along: BUS_HALF_LENGTH + BUS_WINDOW_PROUD,
      across: 0,
      halfLength: BUS_WINDOW_PROUD,
      halfWidth: BUS_WINDSCREEN_HALF_WIDTH,
      bottom: BUS_WINDSCREEN_BOTTOM,
      top: BUS_WINDSCREEN_TOP,
    },
    GLASS_COLOR,
  )
}

function addBusDestinationSign(structure: TriangleSoup, space: LocalSpace) {
  const signAlong = BUS_HALF_LENGTH + BUS_SIGN_PROUD
  box(structure, space, { along: signAlong, across: 0, halfLength: BUS_SIGN_PROUD, halfWidth: BUS_SIGN_HALF_WIDTH, bottom: BUS_SIGN_BOTTOM, top: BUS_SIGN_TOP }, BUS_SIGN_COLOR)
  box(
    structure,
    space,
    {
      along: signAlong + BUS_SIGN_PROUD,
      across: 0,
      halfLength: BUS_SIGN_PROUD,
      halfWidth: BUS_SIGN_TEXT_HALF_WIDTH,
      bottom: BUS_SIGN_BOTTOM + BUS_SIGN_TEXT_INSET,
      top: BUS_SIGN_TOP - BUS_SIGN_TEXT_INSET,
    },
    BUS_SIGN_TEXT_COLOR,
  )
}

export function addBus(structure: TriangleSoup, point: UnitPoint, headingDegrees: number, bodyColor: Color) {
  asEntity('bus', () => {
    recordSolid('bus', frameAt(point, 1.3, 0.45, headingDegrees))
    const space = localSpace(point, headingDegrees)
    addWheelRows(structure, space, BUS_WHEEL_POSITIONS, [BUS_WHEEL_ACROSS, -BUS_WHEEL_ACROSS], BUS_WHEEL_RADIUS, BUS_WHEEL_WIDTH)
    addBusBody(structure, space, bodyColor)
    addBusWindows(structure, space)
    addBusDestinationSign(structure, space)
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
