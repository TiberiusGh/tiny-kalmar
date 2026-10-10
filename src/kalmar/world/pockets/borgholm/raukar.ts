import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const STACKS: { point: UnitPoint; height: number; radius: number }[] = [
  { point: [-2.3, 4.7], height: 1.1, radius: 0.35 },
  { point: [-0.2, 5.05], height: 1.7, radius: 0.4 },
  { point: [2.3, 4.6], height: 1.3, radius: 0.35 },
  { point: [3.4, 3.9], height: 0.8, radius: 0.3 },
]
const ARCH_PILLARS: UnitPoint[] = [[-4.0, 3.3], [-3.0, 3.6]]
const ARCH_HEIGHT = 1.2
const ARCH_RADIUS = 0.34
const STONE_COLOR = new Color('#6a6258')
const STONE_DARK_COLOR = new Color('#a29482')
const SEGMENTS = 7

function addStack(parts: PocketParts, point: UnitPoint, height: number, radius: number, color: Color) {
  const profile = [
    { radius: radius * 1.15, height: -0.05 },
    { radius: radius * 0.8, height: height * 0.45 },
    { radius: radius * 0.6, height: height * 0.75 },
    { radius: radius * 1.05, height: height * 0.9 },
    { radius: radius * 0.7, height: height },
    { radius: 0, height: height + 0.1 },
  ]
  lathe(parts.structure, point, profile, SEGMENTS, color)
}

function addArch(parts: PocketParts) {
  for (const pillar of ARCH_PILLARS) addStack(parts, pillar, ARCH_HEIGHT, ARCH_RADIUS, STONE_COLOR)
  const middle: UnitPoint = [(ARCH_PILLARS[0][0] + ARCH_PILLARS[1][0]) / 2, (ARCH_PILLARS[0][1] + ARCH_PILLARS[1][1]) / 2]
  prism(parts.structure, frameAt(middle, 0.7, 0.28, 16), ARCH_HEIGHT * 0.78, ARCH_HEIGHT * 0.78 + 0.28, STONE_DARK_COLOR, STONE_DARK_COLOR)
}

export function addRaukar(parts: PocketParts) {
  STACKS.forEach((stack, index) => addStack(parts, stack.point, stack.height, stack.radius, index % 2 === 0 ? STONE_COLOR : STONE_DARK_COLOR))
  addArch(parts)
}
