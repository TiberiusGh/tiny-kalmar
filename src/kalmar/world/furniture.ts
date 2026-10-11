import { Color } from 'three'
import type { OrientedFrame } from '../buildings/orientedFrame'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { addDiscPad, addPad } from './decor'
import { recordLane } from './laneRecords'
import { segmentFrame, segmentSpace } from './propShapes'

export type PavingStyle = 'cobble' | 'flagstone' | 'gravel' | 'asphalt'

export type { FenceStyle } from './furnitureFences'
export { addFence } from './furnitureFences'
export { addBarrel, addBike, addCrates, addFlagPole, addPlanter, addSignpost } from './furnitureProps'
export { addLandmarkPlaque } from './landmarkPlaque'
export { addBin, addBollard, addCrossing, addManholeCover, addPoleWithLamp, addStreetWires, addUtilityPole, POLE_WIRE_HEIGHT } from './furnitureStreet'
export { addBusStop, addMarketStall } from './furnitureStructures'
export { addBoat, addBoatOnLand, addJetty } from './furnitureWater'
export { SEA_LEVEL_HEIGHT } from './propShapes'

interface PavingColors {
  surface: Color
  kerb: Color
}

const PAVING_COLORS: Record<PavingStyle, PavingColors> = {
  cobble: { surface: new Color('#cdbfa5'), kerb: new Color('#bdb096') },
  flagstone: { surface: new Color('#e6dcc8'), kerb: new Color('#d6cbb6') },
  gravel: { surface: new Color('#ecd9a8'), kerb: new Color('#dcc896') },
  asphalt: { surface: new Color('#808690'), kerb: new Color('#70757e') },
}
const CENTRE_LINE_COLOR = new Color('#f1ead0')
const LANE_LIFT = 0.06
const SURFACE_RAISE = 0.004
const LINE_RAISE = 0.008
const KERB_WIDTH = 0.1
const CENTRE_LINE_MINIMUM_HALF_WIDTH = 1.2
const DASH_LENGTH = 0.35
const DASH_PERIOD = 0.7
const DASH_HALF_WIDTH = 0.03

function addKerbStrips(details: TriangleSoup, start: UnitPoint, end: UnitPoint, halfWidth: number, kerb: Color) {
  const { length, space } = segmentSpace(start, end)
  for (const side of [-1, 1]) {
    const strip = space.frame(length / 2, side * (halfWidth - KERB_WIDTH / 2), length / 2, KERB_WIDTH / 2)
    addPad(details, strip, LANE_LIFT + SURFACE_RAISE / 2, kerb)
  }
}

function addCentreLine(details: TriangleSoup, start: UnitPoint, end: UnitPoint) {
  const { length, space } = segmentSpace(start, end)
  for (let dashStart = 0.2; dashStart + DASH_LENGTH < length; dashStart += DASH_PERIOD) {
    addPad(details, space.frame(dashStart + DASH_LENGTH / 2, 0, DASH_LENGTH / 2, DASH_HALF_WIDTH), LANE_LIFT + LINE_RAISE, CENTRE_LINE_COLOR)
  }
}

export function addLane(details: TriangleSoup, points: UnitPoint[], halfWidth: number, style: PavingStyle) {
  recordLane({ points, halfWidth, style })
  const { surface, kerb } = PAVING_COLORS[style]
  const surfaceHalfWidth = halfWidth - KERB_WIDTH
  const endPoints = [points[0], points[points.length - 1]]
  for (const point of endPoints) addDiscPad(details, point, halfWidth, LANE_LIFT, kerb)
  for (const point of points) addDiscPad(details, point, surfaceHalfWidth, LANE_LIFT + SURFACE_RAISE, surface)
  for (let index = 0; index < points.length - 1; index++) {
    addKerbStrips(details, points[index], points[index + 1], halfWidth, kerb)
    addPad(details, segmentFrame(points[index], points[index + 1], surfaceHalfWidth), LANE_LIFT + SURFACE_RAISE, surface)
    if (style === 'asphalt' && halfWidth >= CENTRE_LINE_MINIMUM_HALF_WIDTH) addCentreLine(details, points[index], points[index + 1])
  }
}

export function addSquare(details: TriangleSoup, frame: OrientedFrame, style: PavingStyle) {
  const { surface, kerb } = PAVING_COLORS[style]
  addPad(details, { ...frame, halfLength: frame.halfLength + KERB_WIDTH / 2, halfWidth: frame.halfWidth + KERB_WIDTH / 2 }, LANE_LIFT, kerb)
  addPad(details, frame, LANE_LIFT + SURFACE_RAISE, surface)
}
