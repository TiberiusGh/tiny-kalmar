import type { Color, Vector3 } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import type { TriangleSoup } from './triangleSoup'
import { localWallSurface, type WallSurface } from './wallTrim'

export interface ArchedWindow {
  centre: UnitPoint
  facing: UnitPoint
  bottom: number
  width: number
  height: number
  surround: number
}

export interface ArchedWindowColors {
  pane: Color
  surround: Color
}

const ARCH_SEGMENTS = 6
const LOCAL_HALF_SPAN = 1
const PANE_OUTSET = 0.012
const SURROUND_OUTSET = 0.035
const SILL_DEPTH = 0.06

function pointOnWall(wall: WallSurface, offset: number, height: number, outset: number) {
  return wall.pointAt(0.5 + offset / wall.length, height, outset)
}

function archPoint(wall: WallSurface, radius: number, springHeight: number, step: number, outset: number) {
  const angle = Math.PI - (step / ARCH_SEGMENTS) * Math.PI
  return pointOnWall(wall, Math.cos(angle) * radius, springHeight + Math.sin(angle) * radius, outset)
}

function facingQuad(soup: TriangleSoup, corners: Vector3[], facing: Vector3, color: Color) {
  soup.addFacingTriangle(corners[0], corners[1], corners[2], facing, color)
  soup.addFacingTriangle(corners[0], corners[2], corners[3], facing, color)
}

function addPane(soup: TriangleSoup, wall: WallSurface, window: ArchedWindow, springHeight: number, color: Color) {
  const halfWidth = window.width / 2
  const corners = [
    [-halfWidth, window.bottom],
    [halfWidth, window.bottom],
    [halfWidth, springHeight],
    [-halfWidth, springHeight],
  ].map(([offset, height]) => pointOnWall(wall, offset, height, PANE_OUTSET))
  facingQuad(soup, corners, wall.outwardDirection, color)
  const hub = pointOnWall(wall, 0, springHeight, PANE_OUTSET)
  for (let step = 0; step < ARCH_SEGMENTS; step++) {
    soup.addFacingTriangle(
      hub,
      archPoint(wall, halfWidth, springHeight, step, PANE_OUTSET),
      archPoint(wall, halfWidth, springHeight, step + 1, PANE_OUTSET),
      wall.outwardDirection,
      color,
    )
  }
}

function addSurround(soup: TriangleSoup, wall: WallSurface, window: ArchedWindow, springHeight: number, color: Color) {
  const inner = window.width / 2
  const outer = inner + window.surround
  for (const side of [-1, 1]) {
    const corners = [
      [side * inner, window.bottom],
      [side * outer, window.bottom],
      [side * outer, springHeight],
      [side * inner, springHeight],
    ].map(([offset, height]) => pointOnWall(wall, offset, height, SURROUND_OUTSET))
    facingQuad(soup, corners, wall.outwardDirection, color)
  }
  for (let step = 0; step < ARCH_SEGMENTS; step++) {
    const corners = [
      archPoint(wall, inner, springHeight, step, SURROUND_OUTSET),
      archPoint(wall, outer, springHeight, step, SURROUND_OUTSET),
      archPoint(wall, outer, springHeight, step + 1, SURROUND_OUTSET),
      archPoint(wall, inner, springHeight, step + 1, SURROUND_OUTSET),
    ]
    facingQuad(soup, corners, wall.outwardDirection, color)
  }
  const sillFront = [
    [-outer, window.bottom - window.surround],
    [outer, window.bottom - window.surround],
    [outer, window.bottom],
    [-outer, window.bottom],
  ].map(([offset, height]) => pointOnWall(wall, offset, height, SILL_DEPTH))
  facingQuad(soup, sillFront, wall.outwardDirection, color)
  const sillTop = [
    pointOnWall(wall, -outer, window.bottom, 0),
    pointOnWall(wall, outer, window.bottom, 0),
    pointOnWall(wall, outer, window.bottom, SILL_DEPTH),
    pointOnWall(wall, -outer, window.bottom, SILL_DEPTH),
  ]
  facingQuad(soup, sillTop, wall.pointAt(0.5, 1, 0).sub(wall.pointAt(0.5, 0, 0)), color)
}

export function addArchedWindow(soup: TriangleSoup, window: ArchedWindow, colors: ArchedWindowColors) {
  const wall = localWallSurface(window.centre, window.facing, LOCAL_HALF_SPAN)
  const springHeight = window.bottom + window.height - window.width / 2
  addPane(soup, wall, window, springHeight, colors.pane)
  addSurround(soup, wall, window, springHeight, colors.surround)
}
