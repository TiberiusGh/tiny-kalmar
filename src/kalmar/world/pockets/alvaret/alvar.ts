import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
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
  [[1.7, 5.0], [1.7, 3.0], [3.4, 2.8]],
  [[-1.7, -5.0], [-1.7, -3.0], [-2.5, -2.85]],
  [[1.7, -5.0], [3.6, -4.4]],
]
const JUNIPERS: { point: UnitPoint; scale: number }[] = [
  { point: [-2.9, 4.4], scale: 1 }, { point: [2.6, 1.6], scale: 1.2 }, { point: [-2.4, -4.4], scale: 0.9 },
  { point: [4.4, -3.4], scale: 1.1 }, { point: [3.6, 4.0], scale: 0.8 }, { point: [-1.2, -1.2], scale: 0.7 },
]
const SHEEP: { point: UnitPoint; heading: number }[] = [
  { point: [2.7, 3.6], heading: 30 }, { point: [3.2, 3.9], heading: 100 }, { point: [-2.6, -3.7], heading: -60 },
]

const COLORS = {
  grass: new Color('#b8b27a'),
  flowers: new Color('#e8c83c'),
  limestone: new Color('#d8d2c0'),
  juniper: new Color('#477f4c'),
  juniperDark: new Color('#3b6c43'),
  wool: new Color('#f1eee6'),
  head: new Color('#2a2420'),
}

function addJuniper(parts: PocketParts, point: UnitPoint, scale: number, index: number) {
  const color = index % 2 === 0 ? COLORS.juniper : COLORS.juniperDark
  const profile = [{ radius: 0.4 * scale, height: 0 }, { radius: 0.3 * scale, height: 0.4 * scale }, { radius: 0, height: scale }]
  lathe(parts.structure, point, profile, 6, color, index)
}

function addSheep(parts: PocketParts, point: UnitPoint, heading: number) {
  const radians = (heading * Math.PI) / 180
  const head: UnitPoint = [point[0] + Math.cos(radians) * 0.3, point[1] + Math.sin(radians) * 0.3]
  prism(parts.structure, frameAt(point, 0.26, 0.17, heading), 0.12, 0.45, COLORS.wool, COLORS.wool)
  prism(parts.structure, frameAt(head, 0.08, 0.07, heading), 0.25, 0.5, COLORS.head, COLORS.head)
  for (const along of [-0.15, 0.15]) {
    for (const across of [-0.09, 0.09]) {
      const leg: UnitPoint = [point[0] + Math.cos(radians) * along - Math.sin(radians) * across, point[1] + Math.sin(radians) * along + Math.cos(radians) * across]
      prism(parts.structure, frameAt(leg, 0.03, 0.03), 0, 0.14, COLORS.head, COLORS.head)
    }
  }
}

export function addStoraAlvaret(parts: PocketParts) {
  addDiscPad(parts.details, [0, 0], 5.3, GRASS_LIFT, COLORS.grass)
  for (const patch of LIMESTONE_PATCHES) addDiscPad(parts.details, patch.centre, patch.radius, FLOWER_LIFT, COLORS.limestone)
  for (const patch of FLOWER_PATCHES) addDiscPad(parts.details, patch.centre, patch.radius, FLOWER_LIFT, COLORS.flowers)
  for (const wall of STONE_WALLS) addFence(parts.structure, wall, 'stone')
  JUNIPERS.forEach((juniper, index) => addJuniper(parts, juniper.point, juniper.scale, index))
  for (const sheep of SHEEP) addSheep(parts, sheep.point, sheep.heading)
  addMeadowGrass(parts, frameAt([0, 0], 4.5, 4.5), 120, 5101)
}
