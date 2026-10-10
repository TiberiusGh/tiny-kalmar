import { Color } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import type { TriangleSoup } from './triangleSoup'
import { wallBox, wallSurface } from './wallTrim'

const GUTTER_COLOR = new Color('#5c6168')
const RAILING_COLOR = new Color('#2f3338')
const GUTTER_DROP = 0.12
const GUTTER_HEIGHT = 0.06
const GUTTER_BACK_OUTSET = 0.08
const GUTTER_FRONT_OUTSET = 0.105
const PIPE_WIDTH = 0.035
const PIPE_TOP_DROP = 0.1
const PIPE_FRONT_OUTSET = 0.04
const PIPE_CORNER_INSET = 0.05
const BALCONY_WIDTH = 0.36
const BALCONY_DEPTH = 0.13
const BALCONY_SLAB_HEIGHT = 0.03
const RAIL_HEIGHT = 0.1
const RAIL_THICKNESS = 0.02

export function addGutter(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, wallHeight: number) {
  const wall = wallSurface(start, end)
  const spec = { centreFraction: 0.5, width: wall.length + 0.12, bottom: wallHeight - GUTTER_DROP, height: GUTTER_HEIGHT, backOutset: GUTTER_BACK_OUTSET, frontOutset: GUTTER_FRONT_OUTSET, isSolid: true }
  wallBox(soup, wall, spec, GUTTER_COLOR)
}

export function addDrainpipe(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, wallHeight: number) {
  const wall = wallSurface(start, end)
  const spec = { centreFraction: PIPE_CORNER_INSET / wall.length, width: PIPE_WIDTH, bottom: 0, height: wallHeight - PIPE_TOP_DROP, backOutset: 0, frontOutset: PIPE_FRONT_OUTSET, isSolid: true }
  wallBox(soup, wall, spec, GUTTER_COLOR)
}

export function addBalcony(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, centreFraction: number, floorHeight: number, trim: Color) {
  const wall = wallSurface(start, end)
  const slab = { centreFraction, width: BALCONY_WIDTH, bottom: floorHeight, height: BALCONY_SLAB_HEIGHT, backOutset: 0, frontOutset: BALCONY_DEPTH, isSolid: true }
  wallBox(soup, wall, slab, trim)
  const railBottom = floorHeight + BALCONY_SLAB_HEIGHT
  const front = { centreFraction, width: BALCONY_WIDTH, bottom: railBottom, height: RAIL_HEIGHT, backOutset: BALCONY_DEPTH - RAIL_THICKNESS, frontOutset: BALCONY_DEPTH, isSolid: true }
  wallBox(soup, wall, front, RAILING_COLOR)
  for (const side of [-1, 1]) {
    const sideFraction = centreFraction + (side * (BALCONY_WIDTH - RAIL_THICKNESS)) / 2 / wall.length
    wallBox(soup, wall, { ...front, centreFraction: sideFraction, width: RAIL_THICKNESS, backOutset: 0 }, RAILING_COLOR)
  }
}
