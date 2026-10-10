import { Color } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import type { TriangleSoup } from './triangleSoup'
import { addRecessedOpening } from './recessedOpening'
import { wallBox, wallPanel, wallSurface, type WallSurface } from './wallTrim'

export interface WindowRow {
  bottomHeight: number
  width: number
  height: number
  spacing: number
}

export interface WindowDressing {
  trim?: Color
  reveal?: Color
  shutter?: Color
}

const DEFAULT_TRIM_COLOR = new Color('#fbf7ee')
const WINDOW_PANE_COLOR = new Color('#34475c')
const STEP_COLOR = new Color('#b9b2a4')
const LAMP_GLASS_COLOR = new Color('#ffe9a8')
const FRAME_MARGIN = 0.03
const FRAME_DEPTH = 0.06
const MULLION_OUTSET = 0.012
const REVEAL_DARKNESS = 0.7
const MULLION_THICKNESS = 0.014
const MULLION_MINIMUM_WIDTH = 0.18
const MULLION_MINIMUM_HEIGHT = 0.22
const SILL_OVERHANG = 0.03
const SILL_HEIGHT = 0.035
const SILL_DEPTH = 0.09
const SHUTTER_WIDTH = 0.07
const SHUTTER_OUTSET = 0.014
const STEP_HEIGHT = 0.08
const STEP_DEPTH = 0.13
const LAMP_SIZE = 0.05

function revealFor(trim: Color) {
  return trim.clone().multiplyScalar(REVEAL_DARKNESS)
}

export function slotCount(start: UnitPoint, end: UnitPoint, spacing: number) {
  const wallLength = Math.hypot(end[0] - start[0], end[1] - start[1])
  return Math.max(1, Math.floor(wallLength / spacing))
}

function addMullions(soup: TriangleSoup, wall: WallSurface, centreFraction: number, row: WindowRow, trim: Color) {
  if (row.width < MULLION_MINIMUM_WIDTH || row.height < MULLION_MINIMUM_HEIGHT) return
  wallPanel(soup, wall, centreFraction, MULLION_THICKNESS, row.bottomHeight, row.height, MULLION_OUTSET, trim)
  wallPanel(soup, wall, centreFraction, row.width, row.bottomHeight + row.height / 2 - MULLION_THICKNESS / 2, MULLION_THICKNESS, MULLION_OUTSET, trim)
}

function addSill(soup: TriangleSoup, wall: WallSurface, centreFraction: number, row: WindowRow, trim: Color) {
  const spec = { centreFraction, width: row.width + SILL_OVERHANG * 2, bottom: row.bottomHeight - SILL_HEIGHT, height: SILL_HEIGHT, backOutset: 0, frontOutset: SILL_DEPTH, isSolid: true }
  wallBox(soup, wall, spec, trim)
}

function addShutters(soup: TriangleSoup, wall: WallSurface, centreFraction: number, row: WindowRow, shutter: Color) {
  const offset = (row.width / 2 + FRAME_MARGIN + SHUTTER_WIDTH / 2) / wall.length
  for (const side of [-1, 1]) {
    wallPanel(soup, wall, centreFraction + side * offset, SHUTTER_WIDTH, row.bottomHeight - FRAME_MARGIN, row.height + FRAME_MARGIN * 2, SHUTTER_OUTSET, shutter)
  }
}

export function addWindow(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, centreFraction: number, row: WindowRow, dressing: WindowDressing = {}) {
  const wall = wallSurface(start, end)
  const trim = dressing.trim ?? DEFAULT_TRIM_COLOR
  const opening = { centreFraction, width: row.width, bottom: row.bottomHeight, height: row.height, frameMargin: FRAME_MARGIN, depth: FRAME_DEPTH, hasBottomFrame: false }
  addRecessedOpening(soup, wall, opening, { frame: trim, reveal: dressing.reveal ?? revealFor(trim), infill: WINDOW_PANE_COLOR })
  addMullions(soup, wall, centreFraction, row, trim)
  addSill(soup, wall, centreFraction, row, trim)
  if (dressing.shutter) addShutters(soup, wall, centreFraction, row, dressing.shutter)
}

export function addWindowRow(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, row: WindowRow, skippedSlot = -1, dressing: WindowDressing = {}) {
  const count = slotCount(start, end, row.spacing)
  for (let slot = 0; slot < count; slot++) {
    if (slot === skippedSlot) continue
    addWindow(soup, start, end, (slot + 0.5) / count, row, dressing)
  }
}

function addPorchLamp(soup: TriangleSoup, wall: WallSurface, doorFraction: number, doorWidth: number, doorHeight: number) {
  const fraction = doorFraction + (doorWidth / 2 + FRAME_MARGIN + 0.08) / wall.length
  const spec = { centreFraction: fraction, width: LAMP_SIZE, bottom: doorHeight * 0.8, height: LAMP_SIZE * 1.4, backOutset: 0, frontOutset: LAMP_SIZE, isSolid: true }
  wallBox(soup, wall, spec, LAMP_GLASS_COLOR)
}

export function addDoor(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, centreFraction: number, doorWidth: number, doorHeight: number, doorColor: Color, trim = DEFAULT_TRIM_COLOR, reveal = revealFor(trim)) {
  const wall = wallSurface(start, end)
  const opening = { centreFraction, width: doorWidth, bottom: 0, height: doorHeight, frameMargin: FRAME_MARGIN, depth: FRAME_DEPTH, hasBottomFrame: false }
  addRecessedOpening(soup, wall, opening, { frame: trim, reveal, infill: doorColor })
  wallBox(soup, wall, { centreFraction, width: doorWidth + 0.16, bottom: 0, height: STEP_HEIGHT, backOutset: 0, frontOutset: STEP_DEPTH, isSolid: true }, STEP_COLOR)
  addPorchLamp(soup, wall, centreFraction, doorWidth, doorHeight)
}
