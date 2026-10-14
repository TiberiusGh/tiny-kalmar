import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { hippedRoof, prism, surfacePoint } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import { addSlantedBox } from '../../slantedBox'

const BODY_HALF_DEPTH = 0.4
const BODY_HALF_WIDTH = 0.35
const BODY_BOTTOM = 0.4
const BODY_TOP = 1.5
const HUB_HEIGHT = 1.15
const SAIL_COUNT = 4
const SAIL_LENGTH = 1.35
const SAIL_HALF_WIDTH = 0.2
const TAIL_LENGTH = 1.2

export const TAR_BLACK = new Color('#2b2622')

const COLORS = {
  stone: new Color('#b9b3a4'),
  roof: new Color('#3a322d'),
  beam: new Color('#2f261f'),
  sailCloth: new Color('#3a2f28'),
}

export function addSail(soup: TriangleSoup, hub: UnitPoint, angle: number) {
  const armDirection: UnitPoint = [Math.sin(angle), Math.cos(angle)]
  const armSide: UnitPoint = [Math.cos(angle), -Math.sin(angle)]
  const corner = (distance: number, side: number) =>
    surfacePoint([hub[0], hub[1] + armDirection[0] * distance + armSide[0] * side], HUB_HEIGHT + armDirection[1] * distance + armSide[1] * side)
  const cloth = [corner(0.25, 0.05), corner(0.25, SAIL_HALF_WIDTH * 2), corner(SAIL_LENGTH, SAIL_HALF_WIDTH * 2), corner(SAIL_LENGTH, 0.05)]
  const beam = [corner(0.1, -0.05), corner(0.1, 0.05), corner(SAIL_LENGTH, 0.05), corner(SAIL_LENGTH, -0.05)]
  const forward = surfacePoint([hub[0] + 1, hub[1]], 0).sub(surfacePoint(hub, 0))
  for (const facing of [forward, forward.clone().negate()]) {
    soup.addFacingTriangle(cloth[0], cloth[1], cloth[2], facing, COLORS.sailCloth)
    soup.addFacingTriangle(cloth[0], cloth[2], cloth[3], facing, COLORS.sailCloth)
    soup.addFacingTriangle(beam[0], beam[1], beam[2], facing, COLORS.beam)
    soup.addFacingTriangle(beam[0], beam[2], beam[3], facing, COLORS.beam)
  }
}

function addTailPole(soup: TriangleSoup, base: UnitPoint) {
  const startEast = base[0] - BODY_HALF_DEPTH
  addSlantedBox(soup, {
    start: [startEast, base[1]],
    end: [startEast - TAIL_LENGTH, base[1]],
    halfWidth: 0.05,
    bottomHeightAt: ([east]) => 0.8 - (startEast - east) * 0.6,
    topHeightAt: ([east]) => 0.9 - (startEast - east) * 0.6,
    sideColor: COLORS.beam,
    topColor: COLORS.beam,
    hasEndCaps: true,
  })
}

export function addPostWindmill(soup: TriangleSoup, base: UnitPoint, sailAngle: number, bodyColor: Color) {
  asEntity('building', () => {
    prism(soup, frameAt(base, 0.55, 0.55), -0.05, BODY_BOTTOM, COLORS.stone, COLORS.stone)
    prism(soup, frameAt(base, BODY_HALF_DEPTH, BODY_HALF_WIDTH), BODY_BOTTOM, BODY_TOP, bodyColor, bodyColor)
    hippedRoof(soup, frameAt(base, BODY_HALF_WIDTH + 0.05, BODY_HALF_DEPTH + 0.05, 90), BODY_TOP, 0.55, 0.1, COLORS.roof)
    const hub: UnitPoint = [base[0] + BODY_HALF_DEPTH + 0.1, base[1]]
    prism(soup, frameAt(hub, 0.1, 0.1), HUB_HEIGHT - 0.1, HUB_HEIGHT + 0.1, COLORS.beam, COLORS.beam)
    for (let sail = 0; sail < SAIL_COUNT; sail++) addSail(soup, hub, sailAngle + (sail * Math.PI * 2) / SAIL_COUNT)
    addTailPole(soup, base)
  })
}
