import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addDiscPad, addMeadowGrass, frameAt, LAWN_LIFT } from '../../decor'
import { addFence } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const JUNIPERS: { point: UnitPoint; scale: number }[] = [
  { point: [-3.2, -2.2], scale: 1 }, { point: [-3.6, 2.4], scale: 1.2 }, { point: [-2.9, 4.4], scale: 0.8 },
  { point: [3.4, -4.4], scale: 1.1 }, { point: [5.2, -0.8], scale: 0.9 }, { point: [4.8, 4.6], scale: 1.3 },
  { point: [-1.8, 5.6], scale: 1 }, { point: [2.2, -1.9], scale: 0.7 }, { point: [-4.2, -5], scale: 0.9 },
  { point: [-0.9, -5.4], scale: 0.8 }, { point: [5.4, 2.6], scale: 1 }, { point: [-2.4, 0.9], scale: 0.7 },
]
const STONES: { point: UnitPoint; radius: number }[] = [
  { point: [-2.5, -3.6], radius: 0.3 }, { point: [3.3, -2.8], radius: 0.25 }, { point: [-3, 3.5], radius: 0.35 },
  { point: [4.9, -3.4], radius: 0.28 }, { point: [-1.6, 4.4], radius: 0.22 }, { point: [2.4, -4.6], radius: 0.26 },
  { point: [5.1, 1], radius: 0.3 },
]
const HAY_BALES: { point: UnitPoint; heading: number; lift: number }[] = [
  { point: [3.6, -2.2], heading: 10, lift: 0 }, { point: [4.5, -2], heading: -15, lift: 0 }, { point: [4, -1.3], heading: 5, lift: 0 }, { point: [4.05, -1.3], heading: 40, lift: 0.5 },
]
const STONE_WALLS: UnitPoint[][] = [
  [[2.7, -5.1], [4.2, -4.7], [5.2, -3.7], [5.6, -2.8]],
  [[-3.6, -5.1], [-2.6, -4.6], [-2.1, -4.3]],
]
const MEADOW_PATCHES: { centre: UnitPoint; radius: number }[] = [{ centre: [3.8, -3.2], radius: 1.4 }, { centre: [-3, -3.4], radius: 1.1 }]

const COLORS = {
  juniper: new Color('#477f4c'),
  juniperDark: new Color('#3b6c43'),
  stone: new Color('#a9a79f'),
  hay: new Color('#e6c76a'),
  hayStrap: new Color('#b98f3a'),
  alvar: new Color('#c9c78f'),
}

function addJuniper(parts: PocketParts, point: UnitPoint, scale: number, index: number) {
  const color = index % 2 === 0 ? COLORS.juniper : COLORS.juniperDark
  const profile = [{ radius: 0.4 * scale, height: 0 }, { radius: 0.3 * scale, height: 0.4 * scale }, { radius: 0, height: 1 * scale }]
  lathe(parts.structure, point, profile, 6, color, index)
}

function addStone(parts: PocketParts, point: UnitPoint, radius: number) {
  const profile = [{ radius, height: -0.1 }, { radius: radius * 0.85, height: radius * 0.6 }, { radius: radius * 0.4, height: radius * 0.95 }, { radius: 0, height: radius }]
  lathe(parts.structure, point, profile, 6, COLORS.stone, point[0])
}

function addHayBale(parts: PocketParts, point: UnitPoint, heading: number, lift: number) {
  const frame = frameAt(point, 0.4, 0.3, heading)
  prism(parts.structure, frame, lift, lift + 0.5, COLORS.hay, COLORS.hay)
  prism(parts.details, frameAt(point, 0.04, 0.31, heading), lift, lift + 0.51, COLORS.hayStrap, COLORS.hayStrap)
}

export function addAlvarMeadow(parts: PocketParts) {
  for (const patch of MEADOW_PATCHES) addDiscPad(parts.details, patch.centre, patch.radius, LAWN_LIFT, COLORS.alvar)
  JUNIPERS.forEach((juniper, index) => addJuniper(parts, juniper.point, juniper.scale, index))
  for (const stone of STONES) addStone(parts, stone.point, stone.radius)
  for (const bale of HAY_BALES) addHayBale(parts, bale.point, bale.heading, bale.lift)
  for (const wall of STONE_WALLS) addFence(parts.structure, wall, 'stone')
  addMeadowGrass(parts, frameAt([0, -1], 5, 5), 150, 5101)
}

