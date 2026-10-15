import { Color } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { addWindow, type WindowRow } from './facade'
import { TOWER_RADIUS } from './castleLayout'
import { addCopperHelmet } from './castleHelmet'
import { circleRing } from './orientedFrame'
import { lathe, type LatheStep } from './primitives'
import type { TriangleSoup } from './triangleSoup'

export const RENDER_COLOR = new Color('#f3ead6')
export const STONE_COLOR = new Color('#aaa192')
const CORNICE_COLOR = new Color('#ddd2bb')
const SINK_DEPTH = 0.3
const TOWER_SEGMENTS = 16
const TOWER_BODY_HEIGHT = 4
const FOOT_HEIGHT = 0.9
const FOOT_FLARE = 0.16
const STRING_COURSE_HEIGHT = 2.55
const HELMET_RADIUS = TOWER_RADIUS + 0.13
const SLIT_ROW: WindowRow = { bottomHeight: 1.45, width: 0.1, height: 0.42, spacing: 1 }
const WINDOW_ROW: WindowRow = { bottomHeight: 2.85, width: 0.2, height: 0.5, spacing: 1 }
const MINIMUM_OUTWARD_ALIGNMENT = -0.1
const STONE_DRESSING = { trim: CORNICE_COLOR }

function bodyProfile(): LatheStep[] {
  return [
    { radius: TOWER_RADIUS, height: FOOT_HEIGHT },
    { radius: TOWER_RADIUS, height: TOWER_BODY_HEIGHT - 0.22 },
  ]
}

function footProfile(): LatheStep[] {
  return [
    { radius: TOWER_RADIUS + FOOT_FLARE, height: -SINK_DEPTH },
    { radius: TOWER_RADIUS + 0.03, height: FOOT_HEIGHT - 0.06 },
    { radius: TOWER_RADIUS + 0.05, height: FOOT_HEIGHT - 0.06 },
    { radius: TOWER_RADIUS + 0.05, height: FOOT_HEIGHT },
    { radius: TOWER_RADIUS, height: FOOT_HEIGHT },
  ]
}

function stringCourseProfile(): LatheStep[] {
  return [
    { radius: TOWER_RADIUS, height: STRING_COURSE_HEIGHT },
    { radius: TOWER_RADIUS + 0.04, height: STRING_COURSE_HEIGHT },
    { radius: TOWER_RADIUS + 0.04, height: STRING_COURSE_HEIGHT + 0.08 },
    { radius: TOWER_RADIUS, height: STRING_COURSE_HEIGHT + 0.08 },
  ]
}

function corniceProfile(): LatheStep[] {
  return [
    { radius: TOWER_RADIUS, height: TOWER_BODY_HEIGHT - 0.22 },
    { radius: TOWER_RADIUS + 0.06, height: TOWER_BODY_HEIGHT - 0.16 },
    { radius: TOWER_RADIUS + 0.06, height: TOWER_BODY_HEIGHT - 0.06 },
    { radius: HELMET_RADIUS, height: TOWER_BODY_HEIGHT },
  ]
}

function facesOutward(start: UnitPoint, end: UnitPoint, centre: UnitPoint, castleCentre: UnitPoint) {
  const facetMiddle: UnitPoint = [(start[0] + end[0]) / 2 - centre[0], (start[1] + end[1]) / 2 - centre[1]]
  const outward: UnitPoint = [centre[0] - castleCentre[0], centre[1] - castleCentre[1]]
  const alignment = (facetMiddle[0] * outward[0] + facetMiddle[1] * outward[1]) / (Math.hypot(...facetMiddle) * Math.hypot(...outward))
  return alignment > MINIMUM_OUTWARD_ALIGNMENT
}

function addTowerOpenings(details: TriangleSoup, centre: UnitPoint, castleCentre: UnitPoint) {
  const ring = circleRing(centre, TOWER_RADIUS, TOWER_SEGMENTS, 0)
  ring.forEach((start, index) => {
    const end = ring[(index + 1) % TOWER_SEGMENTS]
    if (index % 2 === 1 || !facesOutward(start, end, centre, castleCentre)) return
    addWindow(details, start, end, 0.5, SLIT_ROW, STONE_DRESSING)
    addWindow(details, start, end, 0.5, WINDOW_ROW, STONE_DRESSING)
  })
}

export function addCornerTower(structure: TriangleSoup, details: TriangleSoup, centre: UnitPoint, castleCentre: UnitPoint) {
  lathe(structure, centre, footProfile(), TOWER_SEGMENTS, STONE_COLOR)
  lathe(structure, centre, bodyProfile(), TOWER_SEGMENTS, RENDER_COLOR)
  lathe(structure, centre, stringCourseProfile(), TOWER_SEGMENTS, CORNICE_COLOR)
  lathe(structure, centre, corniceProfile(), TOWER_SEGMENTS, CORNICE_COLOR)
  addTowerOpenings(details, centre, castleCentre)
  addCopperHelmet(structure, { centre, baseHeight: TOWER_BODY_HEIGHT, radius: HELMET_RADIUS, heightScale: HELMET_RADIUS, segmentCount: TOWER_SEGMENTS, startAngle: 0 }, true)
}
