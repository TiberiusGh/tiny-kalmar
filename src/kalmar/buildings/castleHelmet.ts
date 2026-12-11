import { Color } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { addFlagPole } from './castleProps'
import { circleRing, type OrientedFrame } from './orientedFrame'
import { lathe, prism, type LatheStep } from './primitives'
import type { TriangleSoup } from './triangleSoup'

export const COPPER = new Color('#a9cebd')
const COPPER_SHADE = new Color('#8bb4b5')
const LANTERN_SHADOW = new Color('#2f3b3a')
const GILT = new Color('#e8c25a')
const BELL_STEPS: [number, number][] = [
  [1.0, 0],
  [0.92, 0.1],
  [0.94, 0.3],
  [0.86, 0.62],
  [0.62, 0.98],
  [0.34, 1.24],
  [0.26, 1.34],
]
const LANTERN_FLOOR_STEPS: [number, number][] = [
  [0.3, 1.34],
  [0.3, 1.4],
  [0.18, 1.4],
]
const LANTERN_CORE_STEPS: [number, number][] = [
  [0.18, 1.4],
  [0.18, 1.84],
]
const LANTERN_CAP_STEPS: [number, number][] = [
  [0.34, 1.84],
  [0.34, 1.9],
  [0.28, 1.98],
  [0.18, 2.14],
  [0.08, 2.26],
  [0.05, 2.3],
]
const FINIAL_BALL_STEPS: [number, number][] = [
  [0.04, 2.3],
  [0.08, 2.35],
  [0.08, 2.42],
  [0.04, 2.47],
]
const SPIRE_STEPS: [number, number][] = [
  [0.04, 2.47],
  [0, 3.05],
]
const LANTERN_POST_RADIUS = 0.26
const LANTERN_POST_HALF_SIZE = 0.035
const LANTERN_SEGMENTS = 8
const FLAG_DIRECTION: UnitPoint = [1, 0]

export interface CopperHelmet {
  centre: UnitPoint
  baseHeight: number
  radius: number
  heightScale: number
  segmentCount: number
  startAngle: number
}

function scaledSteps(steps: [number, number][], helmet: CopperHelmet): LatheStep[] {
  return steps.map(([radiusRatio, riseRatio]) => ({ radius: radiusRatio * helmet.radius, height: helmet.baseHeight + riseRatio * helmet.heightScale }))
}

function postFrame(centre: UnitPoint, angle: number, halfSize: number): OrientedFrame {
  const alongAxis: UnitPoint = [Math.cos(angle), Math.sin(angle)]
  return { centre, alongAxis, acrossAxis: [-alongAxis[1], alongAxis[0]], halfLength: halfSize, halfWidth: halfSize }
}

function addLanternPosts(soup: TriangleSoup, helmet: CopperHelmet) {
  const postCentres = circleRing(helmet.centre, LANTERN_POST_RADIUS * helmet.radius, LANTERN_SEGMENTS, Math.PI / LANTERN_SEGMENTS)
  const [bottom, top] = [LANTERN_CORE_STEPS[0][1], LANTERN_CORE_STEPS[1][1]].map((rise) => helmet.baseHeight + rise * helmet.heightScale)
  postCentres.forEach((centre, index) => {
    const angle = Math.PI / LANTERN_SEGMENTS + (index / LANTERN_SEGMENTS) * Math.PI * 2
    prism(soup, postFrame(centre, angle, LANTERN_POST_HALF_SIZE * helmet.radius), bottom, top, COPPER_SHADE, COPPER_SHADE)
  })
}

export function spireTopHeight(helmet: CopperHelmet) {
  return helmet.baseHeight + SPIRE_STEPS[1][1] * helmet.heightScale
}

export function addCopperHelmet(soup: TriangleSoup, helmet: CopperHelmet, hasFlag: boolean) {
  lathe(soup, helmet.centre, scaledSteps(BELL_STEPS, helmet), helmet.segmentCount, COPPER, helmet.startAngle)
  lathe(soup, helmet.centre, scaledSteps(LANTERN_FLOOR_STEPS, helmet), LANTERN_SEGMENTS, COPPER_SHADE)
  lathe(soup, helmet.centre, scaledSteps(LANTERN_CORE_STEPS, helmet), LANTERN_SEGMENTS, LANTERN_SHADOW)
  addLanternPosts(soup, helmet)
  lathe(soup, helmet.centre, scaledSteps(LANTERN_CAP_STEPS, helmet), LANTERN_SEGMENTS, COPPER)
  lathe(soup, helmet.centre, scaledSteps(FINIAL_BALL_STEPS, helmet), 6, GILT)
  lathe(soup, helmet.centre, scaledSteps(SPIRE_STEPS, helmet), 5, COPPER_SHADE)
  if (!hasFlag) return
  const top = spireTopHeight(helmet)
  addFlagPole(soup, helmet.centre, top - 0.25, top + 0.55, FLAG_DIRECTION)
}
