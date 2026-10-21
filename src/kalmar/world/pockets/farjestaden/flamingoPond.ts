import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addDiscPad, PLAZA_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { localSpace, rod } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { FLAMINGO_POND } from './enclosures'
import { blob, offsetPoint } from './shapes'

const SHORE_STONE_COUNT = 11
const SHORE_OPENING_START = 0.55
const SHORE_OPENING_END = 0.75
const REED_CLUSTER_ANGLES = [0.8, 0.86, 0.92]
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
  const { centre, radius } = FLAMINGO_POND
  addDiscPad(parts.details, centre, radius + 0.2, PLAZA_LIFT, COLORS.sand)
  addDiscPad(parts.details, centre, radius + 0.08, PLAZA_LIFT + 0.003, COLORS.mud)
  addDiscPad(parts.details, centre, radius, PLAZA_LIFT + 0.006, COLORS.deepWater)
  addDiscPad(parts.details, centre, radius * 0.72, PLAZA_LIFT + 0.009, COLORS.water)
  addDiscPad(parts.details, offsetPoint(centre, 0, -0.18, 0.15), 0.1, PLAZA_LIFT + 0.012, COLORS.highlight)
}

function isInShoreOpening(fraction: number) {
  return fraction > SHORE_OPENING_START && fraction < SHORE_OPENING_END
}

function addShoreStones(parts: PocketParts) {
  const { centre, radius } = FLAMINGO_POND
  for (let stone = 0; stone < SHORE_STONE_COUNT; stone++) {
    const fraction = stone / SHORE_STONE_COUNT
    if (isInShoreOpening(fraction)) continue
    const angle = fraction * Math.PI * 2
    const point: UnitPoint = [centre[0] + Math.cos(angle) * (radius + 0.2), centre[1] + Math.sin(angle) * (radius + 0.2)]
    const stoneRadius = 0.12 + (stone % 3) * 0.03
    blob(parts.structure, point, stoneRadius * 0.3, stoneRadius, stoneRadius * 0.7, COLORS.stones[stone % COLORS.stones.length], 6)
  }
}

function addReedCluster(parts: PocketParts, angleFraction: number) {
  const { centre, radius } = FLAMINGO_POND
  const angle = angleFraction * Math.PI * 2
  const space = localSpace([centre[0] + Math.cos(angle) * (radius + 0.3), centre[1] + Math.sin(angle) * (radius + 0.3)], 0)
  for (let reed = 0; reed < REEDS_PER_CLUSTER; reed++) {
    const lean = (reed - 2) * 0.05
    const height = 0.55 + (reed % 3) * 0.12
    const base = space.position(lean * 1.5, (reed % 2) * 0.06, 0)
    const tip = space.position(lean * 3, lean, height)
    rod(parts.structure, base, tip, 0.012, COLORS.reed, 3)
    if (reed % 2 === 0) rod(parts.structure, tip, space.position(lean * 3.1, lean, height + 0.1), 0.022, COLORS.reedHead, 4)
  }
}

export function addFlamingoPond(parts: PocketParts) {
  addWaterLayers(parts)
  asEntity('pond', () => {
    addShoreStones(parts)
    for (const angleFraction of REED_CLUSTER_ANGLES) addReedCluster(parts, angleFraction)
  })
}
