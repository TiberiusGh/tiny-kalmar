import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addDiscPad, PLAZA_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { localSpace, rod } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { MONKEY_LAKE } from './enclosures'
import { blob, offsetPoint } from './shapes'

const SHORE_STONE_COUNT = 14
const SHORE_STONE_RING = MONKEY_LAKE.waterRadius + 0.1
const SHORE_GAP_STONES = [0, 1]
const REED_CLUSTER_STONES = [3, 5, 11]
const REEDS_PER_CLUSTER = 5

const COLORS = {
  sand: new Color('#cdb98a'),
  mud: new Color('#7a6a50'),
  deepWater: new Color('#2f7f95'),
  water: new Color('#4fb0c8'),
  highlight: new Color('#9bdbe8'),
  stones: [new Color('#8c8a84'), new Color('#9a978f'), new Color('#7f7d78'), new Color('#aaa69c')],
  reed: new Color('#6b8e3a'),
  reedHead: new Color('#6e4a2a'),
}

function addWaterLayers(parts: PocketParts) {
  const { centre, waterRadius } = MONKEY_LAKE
  addDiscPad(parts.details, centre, waterRadius + 0.18, PLAZA_LIFT, COLORS.sand)
  addDiscPad(parts.details, centre, waterRadius + 0.06, PLAZA_LIFT + 0.003, COLORS.mud)
  addDiscPad(parts.details, centre, waterRadius, PLAZA_LIFT + 0.006, COLORS.deepWater)
  addDiscPad(parts.details, offsetPoint(centre, 0, 0.45, 0), 0.6, PLAZA_LIFT + 0.009, COLORS.water)
  addDiscPad(parts.details, offsetPoint(centre, 0, 0.55, 0.25), 0.12, PLAZA_LIFT + 0.012, COLORS.highlight)
}

function shoreStonePoint(stone: number): UnitPoint {
  const angle = (stone / SHORE_STONE_COUNT) * Math.PI * 2
  return [MONKEY_LAKE.centre[0] + Math.cos(angle) * SHORE_STONE_RING, MONKEY_LAKE.centre[1] + Math.sin(angle) * SHORE_STONE_RING]
}

function addShoreStone(parts: PocketParts, stone: number) {
  const stoneRadius = 0.09 + (stone % 3) * 0.02
  asEntity('rock', () =>
    blob(parts.structure, shoreStonePoint(stone), stoneRadius * 0.3, stoneRadius, stoneRadius * 0.7, COLORS.stones[stone % COLORS.stones.length], 6),
  )
}

function addReedCluster(parts: PocketParts, besideStone: number) {
  const space = localSpace(shoreStonePoint(besideStone + 0.5), 0)
  asEntity('reeds', () => {
    for (let reed = 0; reed < REEDS_PER_CLUSTER; reed++) {
      const lean = (reed - 2) * 0.04
      const height = 0.55 + (reed % 3) * 0.12
      const tip = space.position(lean * 2, lean, height)
      rod(parts.structure, space.position(lean, (reed % 2) * 0.04, 0), tip, 0.012, COLORS.reed, 3)
      if (reed % 2 === 0) rod(parts.structure, tip, space.position(lean * 2.05, lean, height + 0.1), 0.022, COLORS.reedHead, 4)
    }
  })
}

export function addMonkeyLake(parts: PocketParts) {
  addWaterLayers(parts)
  for (let stone = 0; stone < SHORE_STONE_COUNT; stone++) {
    if (!SHORE_GAP_STONES.includes(stone)) addShoreStone(parts, stone)
  }
  for (const stone of REED_CLUSTER_STONES) addReedCluster(parts, stone)
}
