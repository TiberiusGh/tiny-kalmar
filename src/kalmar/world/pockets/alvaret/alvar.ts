import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addDiscPad, addMeadowGrass, frameAt, LAWN_LIFT } from '../../decor'
import { addFence } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const GRASS_LIFT = LAWN_LIFT
const FLOWER_LIFT = LAWN_LIFT + 0.01
const FLOWER_PATCHES: { centre: UnitPoint; radius: number }[] = [
  { centre: [1.5, 3.2], radius: 0.9 },
  { centre: [-1.7, -3.4], radius: 0.8 },
  { centre: [2.2, -3.6], radius: 0.7 },
  { centre: [-2.2, 1.6], radius: 0.6 },
]
const LIMESTONE_PATCHES: { centre: UnitPoint; radius: number }[] = [
  { centre: [1.6, -1.8], radius: 0.8 },
  { centre: [-1.6, 3.8], radius: 0.7 },
  { centre: [3.4, 3.4], radius: 0.9 },
]
const STONE_WALLS: UnitPoint[][] = [
  [
    [1.7, 5.0],
    [1.7, 3.0],
    [3.4, 2.8],
  ],
  [
    [-1.7, -5.0],
    [-1.7, -3.0],
    [-2.5, -2.85],
  ],
  [
    [1.7, -5.0],
    [3.6, -4.4],
  ],
]
export const JUNIPERS: { point: UnitPoint; scale: number }[] = [
  { point: [-2.9, 4.4], scale: 1 },
  { point: [2.0, 1.2], scale: 1.2 },
  { point: [-2.4, -4.4], scale: 0.9 },
  { point: [3.9, -3.4], scale: 1.1 },
  { point: [3.6, 4.0], scale: 0.8 },
  { point: [-1.2, -1.2], scale: 0.7 },
]

const COLORS = {
  grass: new Color('#b8b27a'),
  flowers: new Color('#e8c83c'),
  limestone: new Color('#d8d2c0'),
  juniper: new Color('#477f4c'),
  juniperDark: new Color('#3b6c43'),
}

function addJuniper(parts: PocketParts, point: UnitPoint, scale: number, index: number) {
  const color = index % 2 === 0 ? COLORS.juniper : COLORS.juniperDark
  const profile = [
    { radius: 0.4 * scale, height: 0 },
    { radius: 0.3 * scale, height: 0.4 * scale },
    { radius: 0, height: scale },
  ]
  asEntity('juniper', () => lathe(parts.structure, point, profile, 6, color, index))
}

export function addStoraAlvaret(parts: PocketParts) {
  addDiscPad(parts.details, [0, 0], 5.3, GRASS_LIFT, COLORS.grass)
  for (const patch of LIMESTONE_PATCHES) addDiscPad(parts.details, patch.centre, patch.radius, FLOWER_LIFT, COLORS.limestone)
  for (const patch of FLOWER_PATCHES) addDiscPad(parts.details, patch.centre, patch.radius, FLOWER_LIFT, COLORS.flowers)
  for (const wall of STONE_WALLS) addFence(parts.structure, wall, 'stone')
  JUNIPERS.forEach((juniper, index) => addJuniper(parts, juniper.point, juniper.scale, index))
  addMeadowGrass(parts, frameAt([0, 0], 4.5, 4.5), 120, 5101)
}
