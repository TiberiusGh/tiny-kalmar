import type { Color } from 'three'
import type { TriangleSoup } from './triangleSoup'
import { wallFacet, wallPanel, wallUp, type WallSurface } from './wallTrim'

export interface RecessedOpening {
  centreFraction: number
  width: number
  bottom: number
  height: number
  frameMargin: number
  depth: number
  hasBottomFrame: boolean
}

export interface OpeningColors {
  frame: Color
  reveal: Color
  infill: Color
}

const FRAME_OUTER_OUTSET = 0.015
const INFILL_OUTSET = 0.004

export function addRecessedOpening(soup: TriangleSoup, wall: WallSurface, opening: RecessedOpening, colors: OpeningColors) {
  const { centreFraction, depth } = opening
  const innerHalf = opening.width / 2 / wall.length
  const outerHalf = (opening.width / 2 + opening.frameMargin) / wall.length
  const [innerLeft, innerRight] = [centreFraction - innerHalf, centreFraction + innerHalf]
  const [outerLeft, outerRight] = [centreFraction - outerHalf, centreFraction + outerHalf]
  const innerBottom = opening.bottom
  const innerTop = opening.bottom + opening.height
  const outerBottom = opening.hasBottomFrame ? innerBottom - opening.frameMargin : innerBottom
  const outerTop = innerTop + opening.frameMargin
  const outward = wall.outwardDirection
  const up = wallUp(wall, centreFraction)
  const along = wall.alongDirection

  wallFacet(
    soup,
    wall,
    [
      [outerLeft, outerBottom, FRAME_OUTER_OUTSET],
      [innerLeft, innerBottom, depth],
      [innerLeft, innerTop, depth],
      [outerLeft, outerTop, FRAME_OUTER_OUTSET],
    ],
    outward,
    colors.frame,
  )
  wallFacet(
    soup,
    wall,
    [
      [outerRight, outerBottom, FRAME_OUTER_OUTSET],
      [outerRight, outerTop, FRAME_OUTER_OUTSET],
      [innerRight, innerTop, depth],
      [innerRight, innerBottom, depth],
    ],
    outward,
    colors.frame,
  )
  wallFacet(
    soup,
    wall,
    [
      [outerLeft, outerTop, FRAME_OUTER_OUTSET],
      [outerRight, outerTop, FRAME_OUTER_OUTSET],
      [innerRight, innerTop, depth],
      [innerLeft, innerTop, depth],
    ],
    outward,
    colors.frame,
  )
  if (opening.hasBottomFrame) {
    wallFacet(
      soup,
      wall,
      [
        [outerLeft, outerBottom, FRAME_OUTER_OUTSET],
        [innerLeft, innerBottom, depth],
        [innerRight, innerBottom, depth],
        [outerRight, outerBottom, FRAME_OUTER_OUTSET],
      ],
      outward,
      colors.frame,
    )
  }

  wallFacet(
    soup,
    wall,
    [
      [innerLeft, innerBottom, 0],
      [innerLeft, innerBottom, depth],
      [innerLeft, innerTop, depth],
      [innerLeft, innerTop, 0],
    ],
    along,
    colors.reveal,
  )
  wallFacet(
    soup,
    wall,
    [
      [innerRight, innerBottom, 0],
      [innerRight, innerTop, 0],
      [innerRight, innerTop, depth],
      [innerRight, innerBottom, depth],
    ],
    along.clone().negate(),
    colors.reveal,
  )
  wallFacet(
    soup,
    wall,
    [
      [innerLeft, innerTop, 0],
      [innerRight, innerTop, 0],
      [innerRight, innerTop, depth],
      [innerLeft, innerTop, depth],
    ],
    up.clone().negate(),
    colors.reveal,
  )
  wallPanel(soup, wall, centreFraction, opening.width, innerBottom, opening.height, INFILL_OUTSET, colors.infill)
}
