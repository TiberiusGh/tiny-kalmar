import { Color, ShapeUtils, Vector2, type Vector3 } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { pointFromFrame, rectangleRing, subFrame, type OrientedFrame } from './orientedFrame'
import { flatCap, prism, surfacePoint } from './primitives'
import type { TriangleSoup } from './triangleSoup'

export type Range = [number, number]

export interface ArchOpening {
  centre: number
  halfWidth: number
}

const ARCH_SEGMENTS = 8
const SINK_DEPTH = 0.3
const FACING_PROBE = 0.1

function middleOf(range: Range) {
  return (range[0] + range[1]) / 2
}

function halfSpanOf(range: Range) {
  return (range[1] - range[0]) / 2
}

function framePoint(frame: OrientedFrame, along: number, across: number, height: number) {
  return surfacePoint(pointFromFrame(frame, along, across), height)
}

export function block(soup: TriangleSoup, frame: OrientedFrame, alongRange: Range, acrossRange: Range, heightRange: Range, wallColor: Color, topColor: Color) {
  const centre: UnitPoint = [middleOf(alongRange), middleOf(acrossRange)]
  const halfSize: UnitPoint = [halfSpanOf(alongRange), halfSpanOf(acrossRange)]
  prism(soup, subFrame(frame, centre, halfSize), heightRange[0], heightRange[1], wallColor, topColor)
}

function archProfile(opening: ArchOpening, springHeight: number): UnitPoint[] {
  return Array.from({ length: ARCH_SEGMENTS + 1 }, (_, step): UnitPoint => {
    const angle = Math.PI - (step / ARCH_SEGMENTS) * Math.PI
    return [opening.centre + Math.cos(angle) * opening.halfWidth, springHeight + Math.sin(angle) * opening.halfWidth]
  })
}

function spandrelFace(
  soup: TriangleSoup,
  frame: OrientedFrame,
  across: number,
  side: -1 | 1,
  opening: ArchOpening,
  springHeight: number,
  topHeight: number,
  color: Color,
) {
  const outline: UnitPoint[] = [
    ...archProfile(opening, springHeight),
    [opening.centre + opening.halfWidth, topHeight],
    [opening.centre - opening.halfWidth, topHeight],
  ]
  const corners = outline.map(([along, height]) => framePoint(frame, along, across, height))
  const facing = framePoint(frame, outline[0][0], across + side * FACING_PROBE, outline[0][1]).sub(corners[0])
  const contour = outline.map(([along, height]) => new Vector2(along, height))
  for (const [a, b, c] of ShapeUtils.triangulateShape(contour, [])) soup.addFacingTriangle(corners[a], corners[b], corners[c], facing, color)
}

function archSoffit(soup: TriangleSoup, frame: OrientedFrame, acrossRange: Range, opening: ArchOpening, springHeight: number, color: Color) {
  const profile = archProfile(opening, springHeight)
  const centreOfArch = framePoint(frame, opening.centre, middleOf(acrossRange), springHeight)
  for (let step = 0; step < ARCH_SEGMENTS; step++) {
    const [startAlong, startHeight] = profile[step]
    const [endAlong, endHeight] = profile[step + 1]
    const corners = [
      framePoint(frame, startAlong, acrossRange[0], startHeight),
      framePoint(frame, endAlong, acrossRange[0], endHeight),
      framePoint(frame, endAlong, acrossRange[1], endHeight),
      framePoint(frame, startAlong, acrossRange[1], startHeight),
    ]
    const facing: Vector3 = centreOfArch.clone().sub(corners[0].clone().add(corners[2]).multiplyScalar(0.5))
    soup.addFacingTriangle(corners[0], corners[1], corners[2], facing, color)
    soup.addFacingTriangle(corners[0], corners[2], corners[3], facing, color)
  }
}

export function archway(
  soup: TriangleSoup,
  frame: OrientedFrame,
  acrossRange: Range,
  opening: ArchOpening,
  springHeight: number,
  topHeight: number,
  wallColor: Color,
  topColor: Color,
) {
  spandrelFace(soup, frame, acrossRange[0], -1, opening, springHeight, topHeight, wallColor)
  spandrelFace(soup, frame, acrossRange[1], 1, opening, springHeight, topHeight, wallColor)
  archSoffit(soup, frame, acrossRange, opening, springHeight, wallColor)
  const capFrame = subFrame(frame, [opening.centre, middleOf(acrossRange)], [opening.halfWidth, halfSpanOf(acrossRange)])
  flatCap(soup, rectangleRing(capFrame), topHeight, topColor)
}

export function archedWall(
  soup: TriangleSoup,
  frame: OrientedFrame,
  acrossRange: Range,
  openings: ArchOpening[],
  springHeight: number,
  topHeight: number,
  wallColor: Color,
  topColor: Color,
) {
  let pierStart = -frame.halfLength
  for (const opening of openings) {
    block(soup, frame, [pierStart, opening.centre - opening.halfWidth], acrossRange, [-SINK_DEPTH, topHeight], wallColor, topColor)
    archway(soup, frame, acrossRange, opening, springHeight, topHeight, wallColor, topColor)
    pierStart = opening.centre + opening.halfWidth
  }
  block(soup, frame, [pierStart, frame.halfLength], acrossRange, [-SINK_DEPTH, topHeight], wallColor, topColor)
}

export function doubleSidedQuad(soup: TriangleSoup, a: Vector3, b: Vector3, c: Vector3, d: Vector3, color: Color) {
  soup.addQuad(a, b, c, d, color)
  soup.addQuad(d, c, b, a, color)
}
