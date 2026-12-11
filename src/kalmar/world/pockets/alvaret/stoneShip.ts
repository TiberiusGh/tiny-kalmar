import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const SHIP_CENTRE: UnitPoint = [3.1, -0.5]
const SHIP_HALF_LENGTH = 1.9
const SHIP_HALF_WIDTH = 0.75
const STONE_COUNT = 23
const BOW_AND_STERN_HEIGHT = 0.95
const SIDE_HEIGHT = 0.45
const MOUNDS: { point: UnitPoint; radius: number }[] = [
  { point: [4.4, 2.2], radius: 0.55 },
  { point: [4.6, -2.6], radius: 0.5 },
  { point: [1.9, 2.3], radius: 0.45 },
]
const SLABS: { point: UnitPoint; heading: number }[] = [
  { point: [4.4, 0.8], heading: 20 },
  { point: [4.3, -1.3], heading: -15 },
]

const STONE_COLOR = new Color('#8f8f89')
const SLAB_COLOR = new Color('#d8d2c0')
const MOUND_COLOR = new Color('#9bb26a')

function stoneAt(index: number) {
  const angle = (index / STONE_COUNT) * Math.PI * 2
  const point: UnitPoint = [SHIP_CENTRE[0] + Math.sin(angle) * SHIP_HALF_WIDTH, SHIP_CENTRE[1] + Math.cos(angle) * SHIP_HALF_LENGTH]
  const isEnd = Math.abs(Math.cos(angle)) > 0.93
  const heading = (-angle * 180) / Math.PI
  return { point, heading, height: isEnd ? BOW_AND_STERN_HEIGHT : SIDE_HEIGHT + 0.15 * Math.sin(index * 2.3) }
}

function addStone(parts: PocketParts, index: number) {
  const stone = stoneAt(index)
  prism(parts.structure, frameAt(stone.point, 0.1, 0.16, stone.heading), -0.05, stone.height, STONE_COLOR, STONE_COLOR)
}

function addMound(parts: PocketParts, point: UnitPoint, radius: number) {
  lathe(
    parts.structure,
    point,
    [
      { radius, height: -0.05 },
      { radius: radius * 0.7, height: 0.18 },
      { radius: 0, height: 0.28 },
    ],
    8,
    MOUND_COLOR,
  )
}

function addSlab(parts: PocketParts, point: UnitPoint, heading: number) {
  prism(parts.structure, frameAt(point, 0.4, 0.25, heading), -0.05, 0.12, SLAB_COLOR, SLAB_COLOR)
}

export function addStoneShip(parts: PocketParts) {
  asEntity('monument', () => {
    for (let index = 0; index < STONE_COUNT; index++) addStone(parts, index)
    for (const mound of MOUNDS) addMound(parts, mound.point, mound.radius)
    for (const slab of SLABS) addSlab(parts, slab.point, slab.heading)
  })
}
