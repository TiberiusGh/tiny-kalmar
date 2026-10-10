import { Color } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import type { TriangleSoup } from './triangleSoup'
import { wallBox, wallPanel, wallSurface, type WallSurface } from './wallTrim'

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
const RAIL_THICKNESS = 0.016
const POST_THICKNESS = 0.012
const POSTS_ACROSS_FRONT = 5
const CORNICE_HEIGHT = 0.09
const STRING_COURSE_HEIGHT = 0.05
const PLINTH_BAND_OUTSET = 0.03
const FASCIA_HEIGHT = 0.08
const FASCIA_TOP_LIFT = 0.03
const EAVE_SHADOW_HEIGHT = 0.1
const EAVE_SHADOW_DARKNESS = 0.78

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

export function addCornice(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, wallHeight: number, outset: number, trim: Color) {
  const wall = wallSurface(start, end)
  const spec = { centreFraction: 0.5, width: wall.length, bottom: wallHeight - CORNICE_HEIGHT, height: CORNICE_HEIGHT, backOutset: 0, frontOutset: outset, isSolid: true }
  wallBox(soup, wall, spec, trim)
}

export function addStringCourse(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, bottom: number, trim: Color) {
  const wall = wallSurface(start, end)
  const spec = { centreFraction: 0.5, width: wall.length, bottom, height: STRING_COURSE_HEIGHT, backOutset: 0, frontOutset: PLINTH_BAND_OUTSET, isSolid: true }
  wallBox(soup, wall, spec, trim)
}

export function addPlinthBand(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, plinthHeight: number, plinth: Color) {
  const wall = wallSurface(start, end)
  const spec = { centreFraction: 0.5, width: wall.length, bottom: 0, height: plinthHeight, backOutset: 0, frontOutset: PLINTH_BAND_OUTSET, isSolid: true }
  wallBox(soup, wall, spec, plinth)
}

export function addFascia(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, wallHeight: number, overhang: number, trim: Color) {
  const wall = wallSurface(start, end)
  const spec = { centreFraction: 0.5, width: wall.length + overhang * 2, bottom: wallHeight + FASCIA_TOP_LIFT - FASCIA_HEIGHT, height: FASCIA_HEIGHT, backOutset: 0, frontOutset: overhang, isSolid: true }
  wallBox(soup, wall, spec, trim)
}

export function addEaveShadow(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, wallHeight: number, facade: Color) {
  const wall = wallSurface(start, end)
  wallPanel(soup, wall, 0.5, wall.length, wallHeight - EAVE_SHADOW_HEIGHT, EAVE_SHADOW_HEIGHT, 0.004, facade.clone().multiplyScalar(EAVE_SHADOW_DARKNESS))
}

function addPost(soup: TriangleSoup, wall: WallSurface, fraction: number, outsetCentre: number, bottom: number) {
  const spec = { centreFraction: fraction, width: POST_THICKNESS, bottom, height: RAIL_HEIGHT, backOutset: outsetCentre - POST_THICKNESS / 2, frontOutset: outsetCentre + POST_THICKNESS / 2, isSolid: true }
  wallBox(soup, wall, spec, RAILING_COLOR)
}

export function addBalcony(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, centreFraction: number, floorHeight: number, trim: Color) {
  const wall = wallSurface(start, end)
  const slab = { centreFraction, width: BALCONY_WIDTH, bottom: floorHeight, height: BALCONY_SLAB_HEIGHT, backOutset: 0, frontOutset: BALCONY_DEPTH, isSolid: true }
  wallBox(soup, wall, slab, trim)
  const railBottom = floorHeight + BALCONY_SLAB_HEIGHT
  const topRail = { centreFraction, width: BALCONY_WIDTH, bottom: railBottom + RAIL_HEIGHT, height: RAIL_THICKNESS, backOutset: BALCONY_DEPTH - RAIL_THICKNESS, frontOutset: BALCONY_DEPTH, isSolid: true }
  wallBox(soup, wall, topRail, RAILING_COLOR)
  const postOutset = BALCONY_DEPTH - RAIL_THICKNESS / 2
  const sideOffset = (BALCONY_WIDTH - RAIL_THICKNESS) / 2
  for (let post = 0; post < POSTS_ACROSS_FRONT; post++) {
    const across = -sideOffset + (post / (POSTS_ACROSS_FRONT - 1)) * sideOffset * 2
    addPost(soup, wall, centreFraction + across / wall.length, postOutset, railBottom)
  }
  for (const side of [-1, 1]) {
    const sideFraction = centreFraction + (side * sideOffset) / wall.length
    wallBox(soup, wall, { ...topRail, centreFraction: sideFraction, width: RAIL_THICKNESS, backOutset: 0 }, RAILING_COLOR)
    addPost(soup, wall, sideFraction, BALCONY_DEPTH / 2, railBottom)
  }
}
