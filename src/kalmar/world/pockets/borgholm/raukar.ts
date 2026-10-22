import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import { addRock, pebbleRings, raukRings, RAUK_STONE } from '../../../ground/rocks'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const STACKS: { point: UnitPoint; height: number; radius: number; lean: number }[] = [
  { point: [-2.3, 4.7], height: 1.1, radius: 0.35, lean: 0.12 },
  { point: [-0.2, 5.05], height: 1.7, radius: 0.4, lean: -0.08 },
  { point: [2.3, 4.6], height: 1.3, radius: 0.35, lean: 0.1 },
  { point: [3.4, 3.9], height: 0.8, radius: 0.3, lean: -0.15 },
]
const RUBBLE: { point: UnitPoint; width: number }[] = [
  { point: [-1.4, 4.3], width: 0.14 },
  { point: [0.8, 4.5], width: 0.18 },
  { point: [1.3, 5.1], width: 0.12 },
  { point: [3.0, 3.2], width: 0.15 },
  { point: [-2.9, 4.2], width: 0.12 },
]
const ARCH_PILLARS: UnitPoint[] = [[-4.0, 3.3], [-3.0, 3.6]]
const ARCH_HEIGHT = 1.2
const ARCH_RADIUS = 0.34
const LINTEL_COLOR = new Color('#857c6e')
const STACK_SEGMENTS = 8
const RUBBLE_SEGMENTS = 5
const SEED = 6200

function addStack(parts: PocketParts, point: UnitPoint, height: number, radius: number, lean: number, seed: number) {
  addRock(parts.structure, point, raukRings(radius, height, lean), STACK_SEGMENTS, seed, RAUK_STONE)
}

function addArch(parts: PocketParts) {
  asEntity('rockArch', () => addArchShapes(parts))
}

function addArchShapes(parts: PocketParts) {
  ARCH_PILLARS.forEach((pillar, index) => addStack(parts, pillar, ARCH_HEIGHT, ARCH_RADIUS, 0, SEED + 50 + index))
  const middle: UnitPoint = [(ARCH_PILLARS[0][0] + ARCH_PILLARS[1][0]) / 2, (ARCH_PILLARS[0][1] + ARCH_PILLARS[1][1]) / 2]
  prism(parts.structure, frameAt(middle, 0.7, 0.28, 16), ARCH_HEIGHT * 0.78, ARCH_HEIGHT * 0.78 + 0.28, LINTEL_COLOR, LINTEL_COLOR)
}

function addRubble(parts: PocketParts) {
  RUBBLE.forEach((stone, index) => addRock(parts.structure, stone.point, pebbleRings(stone.width, stone.width * 0.7), RUBBLE_SEGMENTS, SEED + 80 + index, RAUK_STONE))
}

export function addRaukar(parts: PocketParts) {
  STACKS.forEach((stack, index) => addStack(parts, stack.point, stack.height, stack.radius, stack.lean, SEED + index))
  addArch(parts)
  addRubble(parts)
}
