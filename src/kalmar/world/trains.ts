import { asEntity } from './sceneEntities'
import { Color } from 'three'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { beam, box, loft, localSpace, type LocalSpace } from './propShapes'
import { frameAt } from './decor'
import { recordSolid } from './solidFootprints'
import { addFacingQuad, addOutlineCap, addWheelRows, GLASS_COLOR, HEADLIGHT_COLOR, offsetOutline, roundedOutline, TRIM_COLOR } from './vehicleShapes'

export type CabSide = 1 | -1

const RAIL_TOP_HEIGHT = 0.14
const BODY_STRIPE_COLOR = new Color('#2a4f8f')
const BODY_COLOR = new Color('#e3e6e8')
const ROOF_COLOR = new Color('#9aa3ab')
const UNDERFRAME_COLOR = new Color('#3e434b')
const DOOR_COLOR = new Color('#c8353a')
const DOOR_GLASS_COLOR = new Color('#3c5f7a')
const BELLOWS_COLOR = new Color('#23262b')
const PANTOGRAPH_COLOR = new Color('#2b2f35')

const HALF_LENGTH = 1.05
const HALF_WIDTH = 0.5
const CORNER_RADIUS = 0.14
const UNDERFRAME_BOTTOM = 0.2
const STRIPE_BOTTOM = 0.34
const STRIPE_TOP = 0.62
const WINDOW_BOTTOM = 0.62
const BODY_TOP = 1.14
const ROOF_TOP = 1.24
const ROOF_HALF_LENGTH_SHRINK = 0.1
const ROOF_HALF_WIDTH = 0.34
const NOSE_SETBACK = 0.34
const WINDSCREEN_BOTTOM = 0.74
const WINDSCREEN_TOP = 1.08
const WINDSCREEN_HALF_WIDTH = 0.3
const WINDSCREEN_PROUD = 0.012
const DOOR_ALONG = [-0.45, 0.45]
const DOOR_HALF_LENGTH = 0.13
const DOOR_PROUD = 0.012
const DOOR_PANE_BOTTOM = 0.8
const DOOR_PANE_TOP = 1.06
const WINDOW_BAND_HALF_LENGTH = 0.31
const END_WINDOW_ALONG = 0.82
const END_WINDOW_HALF_LENGTH = 0.1
const WINDOW_BAND_PROUD = 0.01
const MULLION_ALONG = [-0.1, 0.1]
const MULLION_HALF_LENGTH = 0.015
const BOGIE_ALONG = [-0.68, 0.68]
const BOGIE_HALF_LENGTH = 0.18
const BOGIE_HALF_WIDTH = 0.3
const BOGIE_TOP = 0.2
const WHEEL_RADIUS = 0.1
const WHEEL_WIDTH = 0.05
const WHEEL_SPREAD = 0.11
const RAIL_GAUGE_HALF_WIDTH = 0.36
const HEADLIGHT_ACROSS = 0.3
const BELLOWS_HALF_LENGTH = 0.05
const BELLOWS_HALF_WIDTH = 0.3
const BELLOWS_TOP = 1.0
const AIR_CONDITIONER_CAB_SIDE_ALONG = [0.35, -0.1]
const AIR_CONDITIONER_HALF_LENGTH = 0.15
const AIR_CONDITIONER_HALF_WIDTH = 0.16
const AIR_CONDITIONER_HEIGHT = 0.07
const PANTOGRAPH_BASE_ALONG = 0.5
const PANTOGRAPH_KNEE_ALONG = 0.35
const PANTOGRAPH_HEAD_ALONG = 0.5
const PANTOGRAPH_HEAD_HALF_WIDTH = 0.2

function noseSlope(cabSide: CabSide) {
  return { halfLength: HALF_LENGTH - NOSE_SETBACK / 2, offset: -cabSide * (NOSE_SETBACK / 2) }
}

function addUnderframe(structure: TriangleSoup, space: LocalSpace) {
  box(
    structure,
    space,
    { along: 0, across: 0, halfLength: HALF_LENGTH - 0.05, halfWidth: HALF_WIDTH - 0.08, bottom: UNDERFRAME_BOTTOM, top: STRIPE_BOTTOM },
    UNDERFRAME_COLOR,
  )
}

function addBody(structure: TriangleSoup, space: LocalSpace, cabSide: CabSide) {
  const footprint = roundedOutline(HALF_LENGTH, HALF_WIDTH, CORNER_RADIUS)
  const slope = noseSlope(cabSide)
  const upperOutline = offsetOutline(roundedOutline(slope.halfLength, HALF_WIDTH, CORNER_RADIUS), slope.offset)
  loft(structure, space, { outline: footprint, height: STRIPE_BOTTOM }, { outline: footprint, height: STRIPE_TOP }, BODY_STRIPE_COLOR)
  loft(structure, space, { outline: footprint, height: STRIPE_TOP }, { outline: upperOutline, height: BODY_TOP }, BODY_COLOR)
  const roofOutline = roundedOutline(slope.halfLength - ROOF_HALF_LENGTH_SHRINK, ROOF_HALF_WIDTH, CORNER_RADIUS)
  const shiftedRoofOutline = offsetOutline(roofOutline, slope.offset)
  loft(structure, space, { outline: upperOutline, height: BODY_TOP }, { outline: shiftedRoofOutline, height: ROOF_TOP }, ROOF_COLOR)
  addOutlineCap(structure, space, shiftedRoofOutline, ROOF_TOP, ROOF_COLOR)
}

function addWindscreen(structure: TriangleSoup, space: LocalSpace, cabSide: CabSide) {
  const slopeAlong = (height: number) => cabSide * (HALF_LENGTH - (NOSE_SETBACK * (height - STRIPE_TOP)) / (BODY_TOP - STRIPE_TOP) + WINDSCREEN_PROUD)
  const corners = [
    space.position(slopeAlong(WINDSCREEN_BOTTOM), -WINDSCREEN_HALF_WIDTH, WINDSCREEN_BOTTOM),
    space.position(slopeAlong(WINDSCREEN_BOTTOM), WINDSCREEN_HALF_WIDTH, WINDSCREEN_BOTTOM),
    space.position(slopeAlong(WINDSCREEN_TOP), WINDSCREEN_HALF_WIDTH, WINDSCREEN_TOP),
    space.position(slopeAlong(WINDSCREEN_TOP), -WINDSCREEN_HALF_WIDTH, WINDSCREEN_TOP),
  ]
  addFacingQuad(structure, corners, space.position(0, 0, (WINDSCREEN_BOTTOM + WINDSCREEN_TOP) / 2), GLASS_COLOR)
}

function addHeadlights(structure: TriangleSoup, space: LocalSpace, cabSide: CabSide) {
  for (const side of [1, -1]) {
    box(
      structure,
      space,
      { along: cabSide * (HALF_LENGTH + 0.008), across: side * HEADLIGHT_ACROSS, halfLength: 0.008, halfWidth: 0.05, bottom: 0.4, top: 0.5 },
      HEADLIGHT_COLOR,
    )
  }
}

function addWindowBands(structure: TriangleSoup, space: LocalSpace, cabSide: CabSide) {
  for (const side of [1, -1]) {
    const across = side * (HALF_WIDTH + WINDOW_BAND_PROUD / 2)
    box(
      structure,
      space,
      {
        along: -cabSide * END_WINDOW_ALONG,
        across,
        halfLength: END_WINDOW_HALF_LENGTH,
        halfWidth: WINDOW_BAND_PROUD / 2,
        bottom: WINDOW_BOTTOM + 0.1,
        top: BODY_TOP - 0.08,
      },
      GLASS_COLOR,
    )
    box(
      structure,
      space,
      { along: 0, across, halfLength: WINDOW_BAND_HALF_LENGTH, halfWidth: WINDOW_BAND_PROUD / 2, bottom: WINDOW_BOTTOM + 0.1, top: BODY_TOP - 0.08 },
      GLASS_COLOR,
    )
    for (const along of MULLION_ALONG) {
      box(
        structure,
        space,
        {
          along,
          across: across + side * 0.002,
          halfLength: MULLION_HALF_LENGTH,
          halfWidth: WINDOW_BAND_PROUD / 2,
          bottom: WINDOW_BOTTOM + 0.1,
          top: BODY_TOP - 0.08,
        },
        BODY_COLOR,
      )
    }
  }
}

function addDoors(structure: TriangleSoup, space: LocalSpace) {
  for (const side of [1, -1]) {
    for (const along of DOOR_ALONG) {
      const across = side * (HALF_WIDTH + DOOR_PROUD / 2)
      box(structure, space, { along, across, halfLength: DOOR_HALF_LENGTH, halfWidth: DOOR_PROUD / 2, bottom: STRIPE_BOTTOM, top: BODY_TOP - 0.04 }, DOOR_COLOR)
      box(
        structure,
        space,
        { along, across: across + side * 0.004, halfLength: DOOR_HALF_LENGTH - 0.04, halfWidth: DOOR_PROUD / 2, bottom: DOOR_PANE_BOTTOM, top: DOOR_PANE_TOP },
        DOOR_GLASS_COLOR,
      )
    }
  }
}

function addBogies(structure: TriangleSoup, space: LocalSpace) {
  for (const along of BOGIE_ALONG) {
    box(structure, space, { along, across: 0, halfLength: BOGIE_HALF_LENGTH, halfWidth: BOGIE_HALF_WIDTH, bottom: WHEEL_RADIUS, top: BOGIE_TOP }, TRIM_COLOR)
    addWheelRows(structure, space, [along - WHEEL_SPREAD, along + WHEEL_SPREAD], [RAIL_GAUGE_HALF_WIDTH, -RAIL_GAUGE_HALF_WIDTH], WHEEL_RADIUS, WHEEL_WIDTH)
  }
}

function addBellows(structure: TriangleSoup, space: LocalSpace, cabSide: CabSide) {
  box(
    structure,
    space,
    {
      along: -cabSide * (HALF_LENGTH + BELLOWS_HALF_LENGTH),
      across: 0,
      halfLength: BELLOWS_HALF_LENGTH,
      halfWidth: BELLOWS_HALF_WIDTH,
      bottom: STRIPE_BOTTOM,
      top: BELLOWS_TOP,
    },
    BELLOWS_COLOR,
  )
}

function addAirConditioners(structure: TriangleSoup, space: LocalSpace, cabSide: CabSide) {
  for (const along of AIR_CONDITIONER_CAB_SIDE_ALONG) {
    box(
      structure,
      space,
      {
        along: cabSide * along,
        across: 0,
        halfLength: AIR_CONDITIONER_HALF_LENGTH,
        halfWidth: AIR_CONDITIONER_HALF_WIDTH,
        bottom: ROOF_TOP - 0.08,
        top: ROOF_TOP + AIR_CONDITIONER_HEIGHT,
      },
      BODY_COLOR,
    )
  }
}

function addPantograph(structure: TriangleSoup, space: LocalSpace, cabSide: CabSide) {
  const at = (along: number, height: number) => space.position(-cabSide * along, 0, height)
  const base = at(PANTOGRAPH_BASE_ALONG, ROOF_TOP)
  const knee = at(PANTOGRAPH_KNEE_ALONG, ROOF_TOP + 0.22)
  const head = at(PANTOGRAPH_HEAD_ALONG, ROOF_TOP + 0.42)
  beam(structure, base, knee, 0.012, PANTOGRAPH_COLOR)
  beam(structure, knee, head, 0.012, PANTOGRAPH_COLOR)
  box(
    structure,
    space,
    {
      along: -cabSide * PANTOGRAPH_HEAD_ALONG,
      across: 0,
      halfLength: 0.02,
      halfWidth: PANTOGRAPH_HEAD_HALF_WIDTH,
      bottom: ROOF_TOP + 0.42,
      top: ROOF_TOP + 0.45,
    },
    PANTOGRAPH_COLOR,
  )
  box(
    structure,
    space,
    { along: -cabSide * PANTOGRAPH_BASE_ALONG, across: 0, halfLength: 0.06, halfWidth: 0.1, bottom: ROOF_TOP - 0.03, top: ROOF_TOP + 0.04 },
    PANTOGRAPH_COLOR,
  )
}

export function addTrainCar(structure: TriangleSoup, point: UnitPoint, headingDegrees: number, cabSide: CabSide, hasPantograph: boolean) {
  asEntity('train', () => {
    recordSolid('train', frameAt(point, HALF_LENGTH, HALF_WIDTH, headingDegrees))
    const space = localSpace(point, headingDegrees, RAIL_TOP_HEIGHT)
    addBogies(structure, space)
    addUnderframe(structure, space)
    addBody(structure, space, cabSide)
    addWindscreen(structure, space, cabSide)
    addHeadlights(structure, space, cabSide)
    addWindowBands(structure, space, cabSide)
    addDoors(structure, space)
    addBellows(structure, space, cabSide)
    addAirConditioners(structure, space, cabSide)
    if (hasPantograph) addPantograph(structure, space, cabSide)
  })
}
