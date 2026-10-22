import { Color } from 'three'
import { surfacePoint } from '../../../buildings/primitives'
import { addDiscPad, addPad, frameAt, LAWN_LIFT, PLAZA_LIFT, SAND_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { rod } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { penOutline, TIGER_LOG, TIGER_PEN, TIGER_POOL, TIGER_ROCKS, type Boulder } from './enclosures'
import { addMeshFence } from './meshFence'
import { blob } from './shapes'

const FENCE_HEIGHT = 1.0

const COLORS = {
  grass: new Color('#8ba85e'),
  dirt: new Color('#a8895c'),
  poolRim: new Color('#7a6a50'),
  water: new Color('#4fa3b8'),
  rock: [new Color('#8c8a84'), new Color('#9a978f'), new Color('#7f7d78')],
  log: new Color('#6e5238'),
  logEnd: new Color('#c9a56a'),
}

function addGround(parts: PocketParts) {
  const { centre, halfEast, halfNorth } = TIGER_PEN
  addPad(parts.details, frameAt(centre, halfEast, halfNorth), LAWN_LIFT, COLORS.grass)
  addDiscPad(parts.details, [centre[0] + 0.2, centre[1]], 0.6, SAND_LIFT, COLORS.dirt)
}

function addPool(parts: PocketParts) {
  addDiscPad(parts.details, TIGER_POOL.centre, TIGER_POOL.radius, PLAZA_LIFT, COLORS.poolRim)
  addDiscPad(parts.details, TIGER_POOL.centre, TIGER_POOL.radius - 0.06, PLAZA_LIFT + 0.004, COLORS.water)
}

function addRock(parts: PocketParts, { point, radius, height }: Boulder, color: Color) {
  asEntity('rock', () => blob(parts.structure, point, height * 0.35, radius, height * 0.65, color, 6))
}

function addLog(parts: PocketParts) {
  const { start, end, radius } = TIGER_LOG
  asEntity('log', () => {
    rod(parts.structure, surfacePoint(start, radius), surfacePoint(end, radius), radius, COLORS.log, 6)
    for (const point of [start, end]) blob(parts.structure, point, radius, radius * 0.9, radius * 0.9, COLORS.logEnd, 6)
  })
}

export function addTigerEnclosure(parts: PocketParts) {
  addGround(parts)
  addPool(parts)
  TIGER_ROCKS.forEach((rock, index) => addRock(parts, rock, COLORS.rock[index % COLORS.rock.length]))
  addLog(parts)
  addMeshFence(parts.structure, penOutline(TIGER_PEN), FENCE_HEIGHT)
}
