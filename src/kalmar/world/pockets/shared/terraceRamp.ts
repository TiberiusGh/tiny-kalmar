import type { Color } from 'three'
import type { OrientedFrame } from '../../../buildings/orientedFrame'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addPad } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { addSlantedBox } from '../../slantedBox'
import { constantHeight } from '../../../buildings/primitives'

const RAMP_BASE_HEIGHT = -0.3
const RAMP_SURFACE_LIFT = 0.01

export interface TerraceRamp {
  foot: UnitPoint
  top: UnitPoint
  halfWidth: number
  height: number
  color: Color
}

function heightAlongRamp(ramp: TerraceRamp) {
  const [eastRun, northRun] = [ramp.top[0] - ramp.foot[0], ramp.top[1] - ramp.foot[1]]
  const runLengthSquared = eastRun * eastRun + northRun * northRun
  return (point: UnitPoint) => {
    const progress = ((point[0] - ramp.foot[0]) * eastRun + (point[1] - ramp.foot[1]) * northRun) / runLengthSquared
    return Math.min(1, Math.max(0, progress)) * ramp.height + RAMP_SURFACE_LIFT
  }
}

export function addTerraceRamp(parts: PocketParts, ramp: TerraceRamp) {
  addSlantedBox(parts.structure, {
    start: ramp.foot,
    end: ramp.top,
    halfWidth: ramp.halfWidth,
    bottomHeightAt: constantHeight(RAMP_BASE_HEIGHT),
    topHeightAt: heightAlongRamp(ramp),
    sideColor: ramp.color,
    topColor: ramp.color,
    hasEndCaps: true,
  })
}

const TOP_PAD_LIFT = 0.025

export function addTerraceTopPad(parts: PocketParts, frame: OrientedFrame, terraceHeight: number, color: Color) {
  addPad(parts.details, frame, terraceHeight + TOP_PAD_LIFT, color)
}
