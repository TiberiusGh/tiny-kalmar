import { Color, Vector3 } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { block, doubleSidedQuad } from './castleBlocks'
import { circleRing, pointFromFrame, rectangleRing, subFrame, type OrientedFrame } from './orientedFrame'
import { flatCap, lathe, pyramidRoof, surfacePoint, type LatheStep } from './primitives'
import type { TriangleSoup } from './triangleSoup'
import { addFlagCloth } from '../world/signsOfLife'

const POLE_COLOR = new Color('#6b5a45')
const KALMAR_BLUE = new Color('#2f5fa8')
const KALMAR_GOLD = new Color('#f2c54a')
const STONE_COLOR = new Color('#b9b0a0')
const STONE_TOP_COLOR = new Color('#d6cdbb')
const WATER_COLOR = new Color('#4f8fb0')
const WOOD_COLOR = new Color('#8b5a2b')
const HOOP_COLOR = new Color('#4a4038')
const CRATE_COLOR = new Color('#a87b4a')
const CRATE_TOP_COLOR = new Color('#c29660')
const WELL_ROOF_COLOR = new Color('#b5503c')
const FLAG_LENGTH = 0.55
const FLAG_STRIPE_HEIGHT = 0.15
const BANNER_HALF_WIDTH = 0.2
const BANNER_STRIPE_HALF_WIDTH = 0.05
const BANNER_WALL_GAP = 0.02
const WELL_SEGMENTS = 12
const BARREL_SEGMENTS = 8
const WELL_WALL_PROFILE: LatheStep[] = [
  { radius: 0.55, height: -0.1 },
  { radius: 0.55, height: 0.5 },
  { radius: 0.62, height: 0.5 },
  { radius: 0.62, height: 0.6 },
  { radius: 0.36, height: 0.6 },
  { radius: 0.36, height: 0.32 },
]
const BARREL_PROFILE: LatheStep[] = [
  { radius: 0.13, height: 0 },
  { radius: 0.17, height: 0.1 },
  { radius: 0.18, height: 0.2 },
  { radius: 0.17, height: 0.3 },
  { radius: 0.13, height: 0.4 },
  { radius: 0, height: 0.4 },
]
const BARREL_HOOP_PROFILES: LatheStep[][] = [0.09, 0.31].map((height) => [
  { radius: 0.172, height },
  { radius: 0.172, height: height + 0.03 },
])

function clothSidewaysAt(base: UnitPoint, tip: UnitPoint) {
  const baseDirection = surfacePoint(base, 0).normalize()
  const alongCloth = surfacePoint(tip, 0).sub(surfacePoint(base, 0)).normalize()
  return new Vector3().crossVectors(baseDirection, alongCloth).normalize()
}

export function addFlagPole(soup: TriangleSoup, base: UnitPoint, bottomHeight: number, topHeight: number, direction: UnitPoint) {
  lathe(
    soup,
    base,
    [
      { radius: 0.025, height: bottomHeight },
      { radius: 0.025, height: topHeight },
    ],
    5,
    POLE_COLOR,
  )
  const tip: UnitPoint = [base[0] + direction[0] * FLAG_LENGTH, base[1] + direction[1] * FLAG_LENGTH]
  const sideways = clothSidewaysAt(base, tip)
  for (const [stripe, color] of [KALMAR_BLUE, KALMAR_GOLD].entries()) {
    const stripeTop = topHeight - 0.05 - stripe * FLAG_STRIPE_HEIGHT
    const stripeBottom = stripeTop - FLAG_STRIPE_HEIGHT
    const corners = [surfacePoint(base, stripeBottom), surfacePoint(tip, stripeBottom), surfacePoint(tip, stripeTop), surfacePoint(base, stripeTop)]
    addFlagCloth(soup, corners, [0, 1, 1, 0], sideways, color)
  }
}

export function addBanner(soup: TriangleSoup, frame: OrientedFrame, along: number, across: number, bottomHeight: number, topHeight: number) {
  const bannerAcross = across + BANNER_WALL_GAP
  const corner = (alongOffset: number, height: number, lift = 0) => surfacePoint(pointFromFrame(frame, along + alongOffset, bannerAcross + lift), height)
  doubleSidedQuad(
    soup,
    corner(-BANNER_HALF_WIDTH, bottomHeight),
    corner(BANNER_HALF_WIDTH, bottomHeight),
    corner(BANNER_HALF_WIDTH, topHeight),
    corner(-BANNER_HALF_WIDTH, topHeight),
    KALMAR_BLUE,
  )
  doubleSidedQuad(
    soup,
    corner(-BANNER_STRIPE_HALF_WIDTH, bottomHeight, BANNER_WALL_GAP),
    corner(BANNER_STRIPE_HALF_WIDTH, bottomHeight, BANNER_WALL_GAP),
    corner(BANNER_STRIPE_HALF_WIDTH, topHeight, BANNER_WALL_GAP),
    corner(-BANNER_STRIPE_HALF_WIDTH, topHeight, BANNER_WALL_GAP),
    KALMAR_GOLD,
  )
}

export function addWell(soup: TriangleSoup, centre: UnitPoint, frame: OrientedFrame) {
  const atWell: OrientedFrame = { ...frame, centre, halfLength: 0, halfWidth: 0 }
  lathe(soup, centre, WELL_WALL_PROFILE, WELL_SEGMENTS, STONE_COLOR)
  flatCap(soup, circleRing(centre, 0.36, WELL_SEGMENTS, 0), 0.32, WATER_COLOR)
  for (const alongSide of [-1, 1]) {
    for (const acrossSide of [-1, 1]) {
      block(
        soup,
        atWell,
        [alongSide * 0.62 - 0.04, alongSide * 0.62 + 0.04],
        [acrossSide * 0.36 - 0.04, acrossSide * 0.36 + 0.04],
        [0, 1.46],
        STONE_COLOR,
        STONE_TOP_COLOR,
      )
    }
  }
  pyramidRoof(soup, rectangleRing(subFrame(atWell, [0, 0], [0.66, 0.4])), 1.46, 0.36, 0.02, WELL_ROOF_COLOR)
}

export function addBarrel(soup: TriangleSoup, centre: UnitPoint) {
  lathe(soup, centre, BARREL_PROFILE, BARREL_SEGMENTS, WOOD_COLOR)
  for (const hoop of BARREL_HOOP_PROFILES) lathe(soup, centre, hoop, BARREL_SEGMENTS, HOOP_COLOR)
}

export function addCrate(soup: TriangleSoup, frame: OrientedFrame, along: number, across: number, halfSize: number, height: number) {
  block(soup, frame, [along - halfSize, along + halfSize], [across - halfSize, across + halfSize], [0, height], CRATE_COLOR, CRATE_TOP_COLOR)
}
