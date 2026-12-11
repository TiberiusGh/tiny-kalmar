import { asEntity } from './sceneEntities'
import { Color } from 'three'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { box, loft, localSpace, scaledOutline, type LocalSpace } from './propShapes'
import { frameAt } from './decor'
import { recordSolid } from './solidFootprints'
import { addOutlineCap, addOutlineWalls, addWheelRows, endRoundedOutline, GLASS_COLOR, HEADLIGHT_COLOR, TAIL_LIGHT_COLOR, TRIM_COLOR } from './vehicleShapes'

const SIGN_COLOR = new Color('#1f1f1f')
const SIGN_TEXT_COLOR = new Color('#f2a65a')
const DOOR_GLASS_COLOR = new Color('#3c5f7a')
const ROOF_UNIT_COLOR = new Color('#c9cdd2')

const HALF_LENGTH = 1.3
const HALF_WIDTH = 0.45
const FRONT_CORNER_RADIUS = 0.28
const REAR_CORNER_RADIUS = 0.08
const CORNER_SEGMENTS = 3
const FLOOR = 0.2
const SKIRT_TOP = 0.32
const SKIRT_SCALE = 1.012
const SILL = 0.6
const WINDOW_TOP = 1.0
const ROOF_EDGE = 1.0
const ROOF_TOP = 1.14
const ROOF_INSET_SCALE = 0.94
const PILLAR_ALONG = [-1.0, -0.7, -0.4, -0.1, 0.2, 0.5, 0.8]
const PILLAR_HALF_LENGTH = 0.025
const PILLAR_PROUD = 0.012
const DOOR_ALONG = [0.85, -0.2]
const DOOR_HALF_LENGTH = 0.2
const DOOR_BOTTOM = 0.24
const DOOR_PROUD = 0.012
const DOOR_PANE_BOTTOM = 0.34
const DOOR_PANE_TOP = 0.98
const DOOR_SEAM_HALF_LENGTH = 0.012
const WHEEL_RADIUS = 0.17
const WHEEL_WIDTH = 0.12
const WHEEL_ALONG = [0.85, -0.85]
const WHEEL_ACROSS = 0.41
const ARCH_HALF_LENGTH = 0.25
const ARCH_PROUD = 0.008
const ARCH_TOP = 0.44
const SIGN_BOTTOM = 1.02
const SIGN_TOP = 1.12
const SIGN_HALF_WIDTH = 0.17
const SIGN_PROUD = 0.015
const SIGN_TEXT_INSET = 0.02
const MIRROR_ALONG = 1.0
const MIRROR_ARM_HALF_WIDTH = 0.045
const MIRROR_PLATE_ACROSS = 0.54
const MIRROR_BOTTOM = 0.62
const MIRROR_TOP = 0.9
const ROOF_UNIT_ALONG = -0.35
const ROOF_UNIT_HALF_LENGTH = 0.3
const ROOF_UNIT_HALF_WIDTH = 0.22
const ROOF_UNIT_HEIGHT = 0.08
const LIGHT_HALF_WIDTH = 0.05
const LIGHT_ACROSS = 0.17
const BUMPER_HALF_WIDTH = 0.24
const DOOR_SIDE = -1

function busOutline() {
  return endRoundedOutline(HALF_LENGTH, HALF_WIDTH, { front: FRONT_CORNER_RADIUS, rear: REAR_CORNER_RADIUS }, CORNER_SEGMENTS)
}

function addBodyShell(structure: TriangleSoup, space: LocalSpace, bodyColor: Color) {
  const outline = busOutline()
  addOutlineWalls(structure, space, outline, FLOOR, SILL, bodyColor)
  addOutlineWalls(structure, space, scaledOutline(outline, SKIRT_SCALE, SKIRT_SCALE), FLOOR, SKIRT_TOP, TRIM_COLOR)
  addOutlineCap(structure, space, outline, FLOOR, TRIM_COLOR)
  loft(structure, space, { outline, height: SILL }, { outline, height: WINDOW_TOP }, GLASS_COLOR)
}

function addRoof(structure: TriangleSoup, space: LocalSpace, bodyColor: Color) {
  const outline = busOutline()
  const roofTopOutline = scaledOutline(outline, ROOF_INSET_SCALE, ROOF_INSET_SCALE)
  loft(structure, space, { outline, height: ROOF_EDGE }, { outline: roofTopOutline, height: ROOF_TOP }, bodyColor)
  addOutlineCap(structure, space, roofTopOutline, ROOF_TOP, bodyColor)
  box(
    structure,
    space,
    {
      along: ROOF_UNIT_ALONG,
      across: 0,
      halfLength: ROOF_UNIT_HALF_LENGTH,
      halfWidth: ROOF_UNIT_HALF_WIDTH,
      bottom: ROOF_TOP,
      top: ROOF_TOP + ROOF_UNIT_HEIGHT,
    },
    ROOF_UNIT_COLOR,
  )
}

function addWindowPillars(structure: TriangleSoup, space: LocalSpace, bodyColor: Color) {
  for (const side of [1, -1]) {
    for (const along of PILLAR_ALONG) {
      box(
        structure,
        space,
        { along, across: side * (HALF_WIDTH + PILLAR_PROUD / 2), halfLength: PILLAR_HALF_LENGTH, halfWidth: PILLAR_PROUD / 2, bottom: SILL, top: WINDOW_TOP },
        bodyColor,
      )
    }
  }
}

function addDoor(structure: TriangleSoup, space: LocalSpace, along: number, bodyColor: Color) {
  const across = DOOR_SIDE * (HALF_WIDTH + DOOR_PROUD / 2)
  const halfWidth = DOOR_PROUD / 2
  box(structure, space, { along, across, halfLength: DOOR_HALF_LENGTH, halfWidth, bottom: DOOR_BOTTOM, top: WINDOW_TOP }, bodyColor)
  for (const doorLeaf of [-1, 1]) {
    const leafAlong = along + doorLeaf * (DOOR_HALF_LENGTH / 2)
    const leafHalfLength = DOOR_HALF_LENGTH / 2 - DOOR_SEAM_HALF_LENGTH * 2
    box(
      structure,
      space,
      { along: leafAlong, across: across + DOOR_SIDE * halfWidth, halfLength: leafHalfLength, halfWidth, bottom: DOOR_PANE_BOTTOM, top: DOOR_PANE_TOP },
      DOOR_GLASS_COLOR,
    )
  }
}

function addDoors(structure: TriangleSoup, space: LocalSpace, bodyColor: Color) {
  DOOR_ALONG.forEach((along) => addDoor(structure, space, along, bodyColor))
}

function addWheelArches(structure: TriangleSoup, space: LocalSpace) {
  for (const side of [1, -1]) {
    for (const along of WHEEL_ALONG) {
      box(
        structure,
        space,
        { along, across: side * (HALF_WIDTH + ARCH_PROUD / 2), halfLength: ARCH_HALF_LENGTH, halfWidth: ARCH_PROUD / 2, bottom: FLOOR, top: ARCH_TOP },
        TRIM_COLOR,
      )
    }
  }
}

function addDestinationSign(structure: TriangleSoup, space: LocalSpace) {
  const signAlong = HALF_LENGTH + SIGN_PROUD
  box(structure, space, { along: signAlong, across: 0, halfLength: SIGN_PROUD, halfWidth: SIGN_HALF_WIDTH, bottom: SIGN_BOTTOM, top: SIGN_TOP }, SIGN_COLOR)
  box(
    structure,
    space,
    {
      along: signAlong + SIGN_PROUD,
      across: 0,
      halfLength: SIGN_PROUD / 2,
      halfWidth: SIGN_HALF_WIDTH - SIGN_TEXT_INSET,
      bottom: SIGN_BOTTOM + SIGN_TEXT_INSET,
      top: SIGN_TOP - SIGN_TEXT_INSET,
    },
    SIGN_TEXT_COLOR,
  )
}

function addMirrors(structure: TriangleSoup, space: LocalSpace) {
  for (const side of [1, -1]) {
    const armAcross = side * (HALF_WIDTH + (MIRROR_PLATE_ACROSS - HALF_WIDTH) / 2)
    box(
      structure,
      space,
      { along: MIRROR_ALONG, across: armAcross, halfLength: 0.012, halfWidth: MIRROR_ARM_HALF_WIDTH, bottom: MIRROR_TOP - 0.03, top: MIRROR_TOP },
      TRIM_COLOR,
    )
    box(
      structure,
      space,
      { along: MIRROR_ALONG, across: side * MIRROR_PLATE_ACROSS, halfLength: 0.02, halfWidth: 0.015, bottom: MIRROR_BOTTOM, top: MIRROR_TOP },
      TRIM_COLOR,
    )
  }
}

function addLights(structure: TriangleSoup, space: LocalSpace) {
  box(
    structure,
    space,
    { along: HALF_LENGTH + 0.015, across: 0, halfLength: 0.015, halfWidth: BUMPER_HALF_WIDTH, bottom: FLOOR, top: FLOOR + 0.08 },
    TRIM_COLOR,
  )
  for (const side of [1, -1]) {
    box(
      structure,
      space,
      { along: HALF_LENGTH + 0.008, across: side * LIGHT_ACROSS, halfLength: 0.008, halfWidth: LIGHT_HALF_WIDTH, bottom: 0.3, top: 0.38 },
      HEADLIGHT_COLOR,
    )
    box(
      structure,
      space,
      { along: -HALF_LENGTH - 0.008, across: side * LIGHT_ACROSS, halfLength: 0.008, halfWidth: LIGHT_HALF_WIDTH, bottom: 0.34, top: 0.42 },
      TAIL_LIGHT_COLOR,
    )
  }
}

export function addBus(structure: TriangleSoup, point: UnitPoint, headingDegrees: number, bodyColor: Color) {
  asEntity('bus', () => {
    recordSolid('bus', frameAt(point, HALF_LENGTH, HALF_WIDTH, headingDegrees))
    const space = localSpace(point, headingDegrees)
    addWheelRows(structure, space, WHEEL_ALONG, [WHEEL_ACROSS, -WHEEL_ACROSS], WHEEL_RADIUS, WHEEL_WIDTH)
    addBodyShell(structure, space, bodyColor)
    addRoof(structure, space, bodyColor)
    addWindowPillars(structure, space, bodyColor)
    addDoors(structure, space, bodyColor)
    addWheelArches(structure, space)
    addDestinationSign(structure, space)
    addMirrors(structure, space)
    addLights(structure, space)
  })
}
