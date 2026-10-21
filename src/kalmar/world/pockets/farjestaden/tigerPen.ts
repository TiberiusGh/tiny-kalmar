import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addDiscPad, addPad, frameAt, LAWN_LIFT, PLAZA_LIFT, SAND_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { localSpace, rod } from '../../propShapes'
import { penOutline, TIGER_PEN } from './enclosures'
import { addMeshFence } from './meshFence'
import { blob } from './shapes'

const FENCE_HEIGHT = 1.0
const ROCK_OFFSETS: { offset: UnitPoint; radius: number; height: number }[] = [
  { offset: [-0.55, 0.4], radius: 0.22, height: 0.22 },
  { offset: [-0.2, 0.46], radius: 0.17, height: 0.3 },
  { offset: [-0.68, 0.2], radius: 0.16, height: 0.16 },
  { offset: [0.6, -0.45], radius: 0.17, height: 0.16 },
]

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
  addDiscPad(parts.details, [centre[0] - 0.1, centre[1] - 0.1], 0.55, SAND_LIFT, COLORS.dirt)
}

function addPool(parts: PocketParts) {
  const poolCentre: UnitPoint = [TIGER_PEN.centre[0] + 0.5, TIGER_PEN.centre[1] + 0.25]
  addDiscPad(parts.details, poolCentre, 0.33, PLAZA_LIFT, COLORS.poolRim)
  addDiscPad(parts.details, poolCentre, 0.27, PLAZA_LIFT + 0.004, COLORS.water)
}

function addRocks(parts: PocketParts) {
  ROCK_OFFSETS.forEach(({ offset, radius, height }, index) => {
    const point: UnitPoint = [TIGER_PEN.centre[0] + offset[0], TIGER_PEN.centre[1] + offset[1]]
    blob(parts.structure, point, height * 0.35, radius, height * 0.65, COLORS.rock[index % COLORS.rock.length], 6)
  })
}

function addLog(parts: PocketParts) {
  const space = localSpace(TIGER_PEN.centre, 0)
  rod(parts.structure, space.position(-0.35, -0.5, 0.1), space.position(0.45, -0.52, 0.12), 0.1, COLORS.log, 6)
  blob(parts.structure, space.point(0.46, -0.52), 0.12, 0.1, 0.1, COLORS.logEnd, 6)
  blob(parts.structure, space.point(-0.4, -0.5), 0.1, 0.1, 0.1, COLORS.logEnd, 6)
}

export function addTigerEnclosure(parts: PocketParts) {
  addGround(parts)
  addPool(parts)
  addRocks(parts)
  addLog(parts)
  addMeshFence(parts.structure, penOutline(TIGER_PEN), FENCE_HEIGHT)
}
