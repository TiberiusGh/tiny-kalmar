import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addDiscPad, PLAZA_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { box, localSpace, rod, tiltedSlat } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { addPirateShip } from './pirateShip'
import { stripedCone } from './shapes'
import { addSpiralSlides } from './spiralSlides'

const POOL_CENTRE: UnitPoint = [1.9, 3.7]
const POOL_RADIUS = 0.85
const LOUNGER_POSITIONS: UnitPoint[] = [[1.0, 5.0], [1.6, 5.15], [2.2, 5.0]]
const UMBRELLA_POSITION: UnitPoint = [1.6, 4.6]

const COLORS = {
  coping: new Color('#f4f1e8'),
  poolEdge: new Color('#2f95b0'),
  pool: new Color('#3fb5d0'),
  poolLight: new Color('#7fd6e6'),
  loungerFrame: new Color('#f4f1e8'),
  loungerCushion: new Color('#2d7dd2'),
  umbrellaPole: new Color('#e8e3d4'),
  umbrellaStripes: [new Color('#f5c542'), new Color('#f4f1e8')],
}

function addPool(parts: PocketParts) {
  addDiscPad(parts.details, POOL_CENTRE, POOL_RADIUS + 0.14, PLAZA_LIFT, COLORS.coping)
  addDiscPad(parts.details, POOL_CENTRE, POOL_RADIUS, PLAZA_LIFT + 0.004, COLORS.poolEdge)
  addDiscPad(parts.details, POOL_CENTRE, POOL_RADIUS - 0.08, PLAZA_LIFT + 0.007, COLORS.pool)
  addDiscPad(parts.details, [POOL_CENTRE[0] - 0.2, POOL_CENTRE[1] + 0.15], 0.28, PLAZA_LIFT + 0.01, COLORS.poolLight)
}

function addLounger(parts: PocketParts, point: UnitPoint) {
  const space = localSpace(point, 0)
  box(parts.structure, space, { along: 0, across: 0, halfLength: 0.12, halfWidth: 0.28, bottom: 0.1, top: 0.16 }, COLORS.loungerCushion)
  tiltedSlat(parts.structure, space, 0.12, [0.1, 0.16], [0.3, 0.4], 0.05, COLORS.loungerCushion)
  for (const alongSide of [-1, 1]) {
    for (const acrossSide of [-1, 1]) box(parts.structure, space, { along: alongSide * 0.1, across: acrossSide * 0.22, halfLength: 0.02, halfWidth: 0.02, bottom: 0, top: 0.1 }, COLORS.loungerFrame)
  }
}

function addUmbrella(parts: PocketParts) {
  const space = localSpace(UMBRELLA_POSITION, 0)
  rod(parts.structure, space.position(0, 0, 0), space.position(0, 0, 1.3), 0.025, COLORS.umbrellaPole, 4)
  stripedCone(parts.structure, UMBRELLA_POSITION, 0.5, 1.05, 1.35, COLORS.umbrellaStripes, 8)
}

export function addWaterPark(parts: PocketParts) {
  addPool(parts)
  addSpiralSlides(parts)
  addPirateShip(parts)
  asEntity('loungers', () => {
    for (const position of LOUNGER_POSITIONS) addLounger(parts, position)
    addUmbrella(parts)
  })
}
