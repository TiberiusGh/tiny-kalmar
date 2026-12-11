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
  hood?: Color
  flowers?: Color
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
const TALL_WINDOW_HEIGHT = 0.27
const HOOD_HEIGHT = 0.035
const HOOD_OVERHANG = 0.025
const HOOD_DEPTH = 0.05
const FLOWER_BOX_COLOR = new Color('#5a4030')
const FLOWER_BOX_HEIGHT = 0.06
const FLOWER_BOX_DEPTH = 0.12
const FLOWER_BOX_BACK = 0.03
const FLOWER_HEIGHT = 0.05
const FLOWER_LEAF_COLOR = new Color('#4f7a3a')
const DOOR_PANEL_MARGIN = 0.05
const DOOR_PANEL_GAP = 0.03
const DOOR_PANEL_OUTSET = 0.007
const DOOR_PANEL_LIGHTENING = 0.18
const TRANSOM_HEIGHT = 0.08
const TRANSOM_GAP = 0.01
const PILASTER_WIDTH = 0.04
const PILASTER_DEPTH = 0.035
const DOOR_HOOD_HEIGHT = 0.045
const DOOR_HOOD_OVERHANG = 0.05
const DOOR_HOOD_DEPTH = 0.09
const LOWER_STEP_HEIGHT = 0.04
const LOWER_STEP_DEPTH = 0.2
const LOWER_STEP_EXTRA_WIDTH = 0.28

function revealFor(trim: Color) {
  return trim.clone().multiplyScalar(REVEAL_DARKNESS)
}

export function slotCount(start: UnitPoint, end: UnitPoint, spacing: number) {
  const wallLength = Math.hypot(end[0] - start[0], end[1] - start[1])
  return Math.max(1, Math.floor(wallLength / spacing))
}

function glazingBarFractions(row: WindowRow) {
  if (row.height >= TALL_WINDOW_HEIGHT) return [1 / 3, 2 / 3]
  return [1 / 2]
}

function addMullions(soup: TriangleSoup, wall: WallSurface, centreFraction: number, row: WindowRow, trim: Color) {
  if (row.width < MULLION_MINIMUM_WIDTH || row.height < MULLION_MINIMUM_HEIGHT) return
  wallPanel(soup, wall, centreFraction, MULLION_THICKNESS, row.bottomHeight, row.height, MULLION_OUTSET, trim)
  for (const fraction of glazingBarFractions(row)) {
    wallPanel(soup, wall, centreFraction, row.width, row.bottomHeight + row.height * fraction - MULLION_THICKNESS / 2, MULLION_THICKNESS, MULLION_OUTSET, trim)
  }
}

function addWindowHood(soup: TriangleSoup, wall: WallSurface, centreFraction: number, row: WindowRow, hood: Color) {
  const spec = {
    centreFraction,
    width: row.width + (FRAME_MARGIN + HOOD_OVERHANG) * 2,
    bottom: row.bottomHeight + row.height + FRAME_MARGIN,
    height: HOOD_HEIGHT,
    backOutset: 0,
    frontOutset: HOOD_DEPTH,
    isSolid: true,
  }
  wallBox(soup, wall, spec, hood)
}

function addFlowerBox(soup: TriangleSoup, wall: WallSurface, centreFraction: number, row: WindowRow, flowers: Color) {
  const sillBottom = row.bottomHeight - SILL_HEIGHT
  const box = {
    centreFraction,
    width: row.width,
    bottom: sillBottom - FLOWER_BOX_HEIGHT,
    height: FLOWER_BOX_HEIGHT,
    backOutset: FLOWER_BOX_BACK,
    frontOutset: FLOWER_BOX_DEPTH,
    isSolid: true,
  }
  wallBox(soup, wall, box, FLOWER_BOX_COLOR)
  const leaves = {
    ...box,
    width: row.width - 0.02,
    bottom: sillBottom,
    height: FLOWER_HEIGHT * 0.6,
    backOutset: SILL_DEPTH,
    frontOutset: FLOWER_BOX_DEPTH - 0.015,
  }
  wallBox(soup, wall, leaves, FLOWER_LEAF_COLOR)
  for (const side of [-1, 1]) {
    const blossomFraction = centreFraction + (side * row.width) / 4 / wall.length
    wallBox(
      soup,
      wall,
      {
        ...leaves,
        centreFraction: blossomFraction,
        width: row.width / 3.5,
        height: FLOWER_HEIGHT,
        backOutset: SILL_DEPTH + 0.005,
        frontOutset: FLOWER_BOX_DEPTH - 0.005,
      },
      flowers,
    )
  }
}

function addSill(soup: TriangleSoup, wall: WallSurface, centreFraction: number, row: WindowRow, trim: Color) {
  const spec = {
    centreFraction,
    width: row.width + SILL_OVERHANG * 2,
    bottom: row.bottomHeight - SILL_HEIGHT,
    height: SILL_HEIGHT,
    backOutset: 0,
    frontOutset: SILL_DEPTH,
    isSolid: true,
  }
  wallBox(soup, wall, spec, trim)
}

function addShutters(soup: TriangleSoup, wall: WallSurface, centreFraction: number, row: WindowRow, shutter: Color) {
  const offset = (row.width / 2 + FRAME_MARGIN + SHUTTER_WIDTH / 2) / wall.length
  for (const side of [-1, 1]) {
    wallPanel(
      soup,
      wall,
      centreFraction + side * offset,
      SHUTTER_WIDTH,
      row.bottomHeight - FRAME_MARGIN,
      row.height + FRAME_MARGIN * 2,
      SHUTTER_OUTSET,
      shutter,
    )
  }
}

export function addWindow(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, centreFraction: number, row: WindowRow, dressing: WindowDressing = {}) {
  const wall = wallSurface(start, end)
  const trim = dressing.trim ?? DEFAULT_TRIM_COLOR
  const opening = {
    centreFraction,
    width: row.width,
    bottom: row.bottomHeight,
    height: row.height,
    frameMargin: FRAME_MARGIN,
    depth: FRAME_DEPTH,
    hasBottomFrame: false,
  }
  addRecessedOpening(soup, wall, opening, { frame: trim, reveal: dressing.reveal ?? revealFor(trim), infill: WINDOW_PANE_COLOR })
  addMullions(soup, wall, centreFraction, row, trim)
  addSill(soup, wall, centreFraction, row, trim)
  if (dressing.shutter) addShutters(soup, wall, centreFraction, row, dressing.shutter)
  if (dressing.hood) addWindowHood(soup, wall, centreFraction, row, dressing.hood)
  if (dressing.flowers) addFlowerBox(soup, wall, centreFraction, row, dressing.flowers)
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
  const spec = {
    centreFraction: fraction,
    width: LAMP_SIZE,
    bottom: doorHeight * 0.8,
    height: LAMP_SIZE * 1.4,
    backOutset: 0,
    frontOutset: LAMP_SIZE,
    isSolid: true,
  }
  wallBox(soup, wall, spec, LAMP_GLASS_COLOR)
}

export function addDoor(
  soup: TriangleSoup,
  start: UnitPoint,
  end: UnitPoint,
  centreFraction: number,
  doorWidth: number,
  doorHeight: number,
  doorColor: Color,
  trim = DEFAULT_TRIM_COLOR,
  reveal = revealFor(trim),
) {
  const wall = wallSurface(start, end)
  const opening = { centreFraction, width: doorWidth, bottom: 0, height: doorHeight, frameMargin: FRAME_MARGIN, depth: FRAME_DEPTH, hasBottomFrame: false }
  addRecessedOpening(soup, wall, opening, { frame: trim, reveal, infill: doorColor })
  wallBox(
    soup,
    wall,
    { centreFraction, width: doorWidth + 0.16, bottom: 0, height: STEP_HEIGHT, backOutset: 0, frontOutset: STEP_DEPTH, isSolid: true },
    STEP_COLOR,
  )
  addPorchLamp(soup, wall, centreFraction, doorWidth, doorHeight)
}

function addDoorPanels(soup: TriangleSoup, wall: WallSurface, centreFraction: number, doorWidth: number, doorHeight: number, doorColor: Color) {
  const panelColor = doorColor.clone().lerp(DEFAULT_TRIM_COLOR, DOOR_PANEL_LIGHTENING)
  const panelWidth = (doorWidth - DOOR_PANEL_MARGIN * 2 - DOOR_PANEL_GAP) / 2
  const offset = (panelWidth + DOOR_PANEL_GAP) / 2 / wall.length
  for (const side of [-1, 1]) {
    wallPanel(soup, wall, centreFraction + side * offset, panelWidth, DOOR_PANEL_MARGIN * 1.6, doorHeight * 0.42, DOOR_PANEL_OUTSET, panelColor)
    wallPanel(soup, wall, centreFraction + side * offset, panelWidth, doorHeight * 0.55, doorHeight * 0.38, DOOR_PANEL_OUTSET, panelColor)
  }
}

function addTransom(soup: TriangleSoup, wall: WallSurface, centreFraction: number, doorWidth: number, bottom: number, trim: Color) {
  const opening = { centreFraction, width: doorWidth, bottom, height: TRANSOM_HEIGHT, frameMargin: FRAME_MARGIN, depth: FRAME_DEPTH, hasBottomFrame: true }
  addRecessedOpening(soup, wall, opening, { frame: trim, reveal: revealFor(trim), infill: WINDOW_PANE_COLOR })
  wallPanel(soup, wall, centreFraction, MULLION_THICKNESS, bottom, TRANSOM_HEIGHT, MULLION_OUTSET, trim)
}

function addPilasters(soup: TriangleSoup, wall: WallSurface, centreFraction: number, doorWidth: number, height: number, trim: Color) {
  const offset = (doorWidth / 2 + FRAME_MARGIN + PILASTER_WIDTH / 2) / wall.length
  for (const side of [-1, 1]) {
    wallBox(
      soup,
      wall,
      {
        centreFraction: centreFraction + side * offset,
        width: PILASTER_WIDTH,
        bottom: STEP_HEIGHT,
        height: height - STEP_HEIGHT,
        backOutset: 0,
        frontOutset: PILASTER_DEPTH,
        isSolid: true,
      },
      trim,
    )
  }
}

export function addDoorSurround(
  soup: TriangleSoup,
  start: UnitPoint,
  end: UnitPoint,
  centreFraction: number,
  doorWidth: number,
  doorHeight: number,
  doorColor: Color,
  trim: Color,
) {
  const wall = wallSurface(start, end)
  const transomBottom = doorHeight + FRAME_MARGIN + TRANSOM_GAP
  const hoodBottom = transomBottom + TRANSOM_HEIGHT + FRAME_MARGIN
  addDoorPanels(soup, wall, centreFraction, doorWidth, doorHeight, doorColor)
  addTransom(soup, wall, centreFraction, doorWidth, transomBottom, trim)
  addPilasters(soup, wall, centreFraction, doorWidth, hoodBottom, trim)
  const hoodWidth = doorWidth + (FRAME_MARGIN + PILASTER_WIDTH + DOOR_HOOD_OVERHANG) * 2
  wallBox(
    soup,
    wall,
    { centreFraction, width: hoodWidth, bottom: hoodBottom, height: DOOR_HOOD_HEIGHT, backOutset: 0, frontOutset: DOOR_HOOD_DEPTH, isSolid: true },
    trim,
  )
  wallBox(
    soup,
    wall,
    {
      centreFraction,
      width: doorWidth + LOWER_STEP_EXTRA_WIDTH,
      bottom: 0,
      height: LOWER_STEP_HEIGHT,
      backOutset: 0,
      frontOutset: LOWER_STEP_DEPTH,
      isSolid: true,
    },
    STEP_COLOR,
  )
}
