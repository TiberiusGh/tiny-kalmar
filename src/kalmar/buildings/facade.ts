import { Color, Vector3 } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { surfacePoint } from './primitives'
import type { TriangleSoup } from './triangleSoup'

export interface WindowRow {
  bottomHeight: number
  width: number
  height: number
  spacing: number
}

const WINDOW_FRAME_COLOR = new Color('#fbf7ee')
const WINDOW_PANE_COLOR = new Color('#34475c')
const DOOR_FRAME_COLOR = new Color('#f3ecdc')
const FRAME_MARGIN = 0.03
const FRAME_OUTSET = 0.006
const PANE_OUTSET = 0.012

function wallPanel(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, centreFraction: number, width: number, bottomHeight: number, height: number, outset: number, color: Color) {
  const startPoint = surfacePoint(start, 0)
  const endPoint = surfacePoint(end, 0)
  const wallLength = Math.hypot(end[0] - start[0], end[1] - start[1])
  const halfFraction = width / 2 / wallLength
  const chord = endPoint.clone().sub(startPoint)
  const outward = chord.clone().cross(startPoint.clone().lerp(endPoint, 0.5).normalize()).normalize().multiplyScalar(outset)
  const corner = (fraction: number, height: number): Vector3 => {
    const base = startPoint.clone().lerp(endPoint, fraction)
    return base.clone().addScaledVector(base.clone().normalize(), height).add(outward)
  }
  const [left, right] = [centreFraction - halfFraction, centreFraction + halfFraction]
  soup.addQuad(corner(left, bottomHeight), corner(right, bottomHeight), corner(right, bottomHeight + height), corner(left, bottomHeight + height), color)
}

export function slotCount(start: UnitPoint, end: UnitPoint, spacing: number) {
  const wallLength = Math.hypot(end[0] - start[0], end[1] - start[1])
  return Math.max(1, Math.floor(wallLength / spacing))
}

export function addWindow(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, centreFraction: number, row: WindowRow) {
  const frameBottom = row.bottomHeight - FRAME_MARGIN
  wallPanel(soup, start, end, centreFraction, row.width + FRAME_MARGIN * 2, frameBottom, row.height + FRAME_MARGIN * 2, FRAME_OUTSET, WINDOW_FRAME_COLOR)
  wallPanel(soup, start, end, centreFraction, row.width, row.bottomHeight, row.height, PANE_OUTSET, WINDOW_PANE_COLOR)
}

export function addWindowRow(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, row: WindowRow, skippedSlot = -1) {
  const count = slotCount(start, end, row.spacing)
  for (let slot = 0; slot < count; slot++) {
    if (slot === skippedSlot) continue
    addWindow(soup, start, end, (slot + 0.5) / count, row)
  }
}

export function addDoor(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, centreFraction: number, doorWidth: number, doorHeight: number, doorColor: Color) {
  wallPanel(soup, start, end, centreFraction, doorWidth + FRAME_MARGIN * 2, 0, doorHeight + FRAME_MARGIN, FRAME_OUTSET, DOOR_FRAME_COLOR)
  wallPanel(soup, start, end, centreFraction, doorWidth, 0, doorHeight, PANE_OUTSET, doorColor)
}
