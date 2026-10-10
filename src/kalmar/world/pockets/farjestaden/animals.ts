import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const TIGER_BODY = new Color('#e88a2c')
const TIGER_STRIPE = new Color('#2a2420')
const ZEBRA_BODY = new Color('#f4f1e8')
const FLAMINGO_PINK = new Color('#f27fa1')
const FLAMINGO_BEAK = new Color('#2a2420')

function offsetAlong(point: UnitPoint, headingDegrees: number, along: number, across: number): UnitPoint {
  const heading = (headingDegrees * Math.PI) / 180
  return [
    point[0] + Math.cos(heading) * along - Math.sin(heading) * across,
    point[1] + Math.sin(heading) * along + Math.cos(heading) * across,
  ]
}

function addQuadruped(parts: PocketParts, point: UnitPoint, headingDegrees: number, bodyColor: Color, markingColor: Color, scale: number) {
  const part = (along: number, across: number, halfLength: number, halfWidth: number, bottom: number, top: number, color: Color) =>
    prism(parts.structure, frameAt(offsetAlong(point, headingDegrees, along * scale, across * scale), halfLength * scale, halfWidth * scale, headingDegrees), bottom * scale, top * scale, color, color)
  part(0, 0, 0.38, 0.17, 0.22, 0.58, bodyColor)
  part(0.42, 0, 0.14, 0.13, 0.4, 0.82, bodyColor)
  part(0.56, 0, 0.12, 0.1, 0.42, 0.62, bodyColor)
  part(-0.42, 0, 0.1, 0.04, 0.38, 0.55, markingColor)
  for (const along of [-0.28, 0.28]) {
    for (const across of [-0.1, 0.1]) part(along, across, 0.05, 0.05, 0, 0.23, bodyColor)
  }
  for (const along of [-0.2, 0, 0.2]) part(along, 0, 0.04, 0.175, 0.24, 0.57, markingColor)
}

export function addTiger(parts: PocketParts, point: UnitPoint, headingDegrees: number) {
  addQuadruped(parts, point, headingDegrees, TIGER_BODY, TIGER_STRIPE, 1.2)
}

export function addZebra(parts: PocketParts, point: UnitPoint, headingDegrees: number) {
  addQuadruped(parts, point, headingDegrees, ZEBRA_BODY, TIGER_STRIPE, 1.4)
}

export function addFlamingo(parts: PocketParts, point: UnitPoint) {
  lathe(parts.structure, point, [{ radius: 0.02, height: 0 }, { radius: 0.17, height: 0.5 }, { radius: 0.2, height: 0.65 }, { radius: 0.1, height: 0.8 }, { radius: 0, height: 0.85 }], 6, FLAMINGO_PINK)
  prism(parts.structure, frameAt([point[0], point[1] + 0.12], 0.03, 0.1), 0.78, 0.95, FLAMINGO_PINK, FLAMINGO_BEAK)
}
