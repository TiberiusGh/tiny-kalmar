import { Color } from 'three'
import { pointFromFrame, type OrientedFrame } from '../buildings/orientedFrame'
import { prism } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { addPad, frameAt } from './decor'

export type FenceStyle = 'picket' | 'wood' | 'stone' | 'iron'
export type PavingStyle = 'cobble' | 'flagstone' | 'gravel' | 'asphalt'

export const SEA_LEVEL_HEIGHT = -0.6

const STUB_COLOR = new Color('#c9c2b0')
const PAVING_COLORS: Record<PavingStyle, Color> = {
  cobble: new Color('#cfc4ad'),
  flagstone: new Color('#e2d8c3'),
  gravel: new Color('#ecdcb4'),
  asphalt: new Color('#8a8f98'),
}
const LANE_LIFT = 0.06

function segmentFrame(start: UnitPoint, end: UnitPoint, halfWidth: number): OrientedFrame {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]) || 1
  const heading = (Math.atan2(end[1] - start[1], end[0] - start[0]) * 180) / Math.PI
  return frameAt([(start[0] + end[0]) / 2, (start[1] + end[1]) / 2], length / 2, halfWidth, heading)
}

function stubBox(structure: TriangleSoup, point: UnitPoint, halfSize: number, height: number, headingDegrees = 0, bottom = 0) {
  prism(structure, frameAt(point, halfSize, halfSize, headingDegrees), bottom, bottom + height, STUB_COLOR, STUB_COLOR)
}

export function addLane(details: TriangleSoup, points: UnitPoint[], halfWidth: number, style: PavingStyle) {
  for (let index = 0; index < points.length - 1; index++) addPad(details, segmentFrame(points[index], points[index + 1], halfWidth), LANE_LIFT, PAVING_COLORS[style])
}

export function addSquare(details: TriangleSoup, frame: OrientedFrame, style: PavingStyle) {
  addPad(details, frame, LANE_LIFT, PAVING_COLORS[style])
}

export function addFence(structure: TriangleSoup, points: UnitPoint[], style: FenceStyle) {
  const height = style === 'stone' ? 0.5 : 0.7
  for (let index = 0; index < points.length - 1; index++) prism(structure, segmentFrame(points[index], points[index + 1], 0.05), 0, height, STUB_COLOR, STUB_COLOR)
}

export function addPlanter(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  stubBox(structure, point, 0.3, 0.4, headingDegrees)
}

export function addBike(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  prism(structure, frameAt(point, 0.4, 0.05, headingDegrees), 0, 0.55, STUB_COLOR, STUB_COLOR)
}

export function addSignpost(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  stubBox(structure, point, 0.05, 1.6, headingDegrees)
}

export function addFlagPole(structure: TriangleSoup, point: UnitPoint) {
  stubBox(structure, point, 0.05, 3.2)
}

export function addMarketStall(structure: TriangleSoup, frame: OrientedFrame, awningColor: Color) {
  prism(structure, frame, 0, 1.4, STUB_COLOR, awningColor)
}

export function addCrates(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  stubBox(structure, point, 0.25, 0.5, headingDegrees)
}

export function addBarrel(structure: TriangleSoup, point: UnitPoint) {
  stubBox(structure, point, 0.18, 0.5)
}

export function addBusStop(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  prism(structure, frameAt(point, 0.8, 0.3, headingDegrees), 0, 1.8, STUB_COLOR, STUB_COLOR)
}

export function addBoat(structure: TriangleSoup, point: UnitPoint, headingDegrees: number, length: number, hullColor: Color) {
  prism(structure, frameAt(point, length / 2, length / 6, headingDegrees), SEA_LEVEL_HEIGHT - 0.15, SEA_LEVEL_HEIGHT + 0.35, hullColor, hullColor)
}

export function addJetty(structure: TriangleSoup, start: UnitPoint, end: UnitPoint, halfWidth: number) {
  const frame = segmentFrame(start, end, halfWidth)
  prism(structure, frame, SEA_LEVEL_HEIGHT - 0.2, 0.05, STUB_COLOR, STUB_COLOR)
  for (const along of [-frame.halfLength, frame.halfLength]) stubBox(structure, pointFromFrame(frame, along, 0), 0.08, 0.3, 0, 0.05)
}
