import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBoat, addJetty, addLane } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const AXIS_RADIANS = (218 * Math.PI) / 180
const AXIS: UnitPoint = [Math.cos(AXIS_RADIANS), Math.sin(AXIS_RADIANS)]
const SIDE: UnitPoint = [-AXIS[1], AXIS[0]]
const AXIS_HEADING_DEGREES = 218
const JETTY_HALF_WIDTH = 0.4
const MOORED_BOATS = [
  { along: 5.2, side: 0.9, headingOffset: 4, length: 1.1, color: new Color('#c8553d') },
  { along: 4.9, side: -0.9, headingOffset: -5, length: 0.95, color: new Color('#e9e3d2') },
]
const BOLLARD_COLOR = new Color('#3a3a3f')
const LANE_FROM_OBSERVATORY: UnitPoint[] = [[-2.9, -1.9], [-2.75, -2.1], [-2.6, -2.3]]

function pointAt(along: number, side = 0): UnitPoint {
  return [AXIS[0] * along + SIDE[0] * side, AXIS[1] * along + SIDE[1] * side]
}

export const HARBOUR_JETTY_START = pointAt(3.4)
export const HARBOUR_JETTY_END = pointAt(5.4)

function addBollard(parts: PocketParts) {
  const profile = [{ radius: 0.07, height: 0.05 }, { radius: 0.06, height: 0.22 }, { radius: 0.09, height: 0.24 }, { radius: 0, height: 0.26 }]
  lathe(parts.structure, pointAt(5.2, 0.28), profile, 7, BOLLARD_COLOR)
}

export function addHarbour(parts: PocketParts) {
  addLane(parts.details, LANE_FROM_OBSERVATORY, 0.5, 'gravel')
  addJetty(parts.structure, HARBOUR_JETTY_START, HARBOUR_JETTY_END, JETTY_HALF_WIDTH)
  addBollard(parts)
  for (const boat of MOORED_BOATS) addBoat(parts.structure, pointAt(boat.along, boat.side), AXIS_HEADING_DEGREES + boat.headingOffset, boat.length, boat.color)
}
