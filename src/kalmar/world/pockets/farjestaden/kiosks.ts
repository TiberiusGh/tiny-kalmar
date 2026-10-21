import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { box, localSpace, rod, tiltedSlat } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { blob, stripedCone } from './shapes'

const CAFE_CENTRE: UnitPoint = [2.5, 2.2]
const CAFE_HALF_LENGTH = 0.5
const CAFE_HALF_WIDTH = 0.3
const CAFE_WALL_HEIGHT = 0.95
const CAFE_TABLES: UnitPoint[] = [[1.5, 1.35], [2.4, 1.3]]
const ICE_CREAM_CENTRE: UnitPoint = [1.25, 2.55]
const AWNING_STRIPE_ALONGS = [-0.4, -0.2, 0, 0.2, 0.4]
const STOOL_ANGLES = [0.5, 2.6, 4.7]

const COLORS = {
  cafeWall: new Color('#f4efe0'),
  cafeRoof: new Color('#c8453d'),
  window: new Color('#27415c'),
  counter: new Color('#8a5a35'),
  awning: [new Color('#4fa7d9'), new Color('#f4f1e8')],
  umbrella: [new Color('#c8302f'), new Color('#f4f1e8')],
  pole: new Color('#e8e3d4'),
  table: new Color('#f4f1e8'),
  stool: new Color('#c8302f'),
  iceCreamWall: new Color('#f5b6c8'),
  iceCreamRoof: new Color('#f4f1e8'),
  cone: new Color('#d9a45a'),
  scoops: [new Color('#f5b6c8'), new Color('#9bd9b0'), new Color('#f4f1e8')],
  cherry: new Color('#c8302f'),
}

function addCafeAwning(parts: PocketParts) {
  AWNING_STRIPE_ALONGS.forEach((along, index) => {
    const space = localSpace([CAFE_CENTRE[0] + along, CAFE_CENTRE[1]], 0)
    tiltedSlat(parts.structure, space, 0.1, [-CAFE_HALF_WIDTH - 0.35, 0.78], [-CAFE_HALF_WIDTH + 0.02, 0.9], 0.03, COLORS.awning[index % COLORS.awning.length])
  })
}

function addCafe(parts: PocketParts) {
  const space = localSpace(CAFE_CENTRE, 0)
  prism(parts.structure, frameAt(CAFE_CENTRE, CAFE_HALF_LENGTH, CAFE_HALF_WIDTH), 0, CAFE_WALL_HEIGHT, COLORS.cafeWall, COLORS.cafeWall)
  prism(parts.structure, frameAt(CAFE_CENTRE, CAFE_HALF_LENGTH + 0.08, CAFE_HALF_WIDTH + 0.08), CAFE_WALL_HEIGHT, CAFE_WALL_HEIGHT + 0.08, COLORS.cafeRoof, COLORS.cafeRoof)
  box(parts.structure, space, { along: 0, across: -CAFE_HALF_WIDTH - 0.012, halfLength: 0.38, halfWidth: 0.012, bottom: 0.38, top: 0.7 }, COLORS.window)
  box(parts.structure, space, { along: 0, across: -CAFE_HALF_WIDTH - 0.08, halfLength: 0.42, halfWidth: 0.08, bottom: 0.34, top: 0.38 }, COLORS.counter)
  addCafeAwning(parts)
}

function addCafeTable(parts: PocketParts, point: UnitPoint) {
  const space = localSpace(point, 0)
  rod(parts.structure, space.position(0, 0, 0), space.position(0, 0, 1.3), 0.025, COLORS.pole, 4)
  lathe(parts.structure, point, [{ radius: 0.24, height: 0.58 }, { radius: 0.24, height: 0.62 }, { radius: 0, height: 0.62 }], 8, COLORS.table)
  stripedCone(parts.structure, point, 0.5, 1.12, 1.42, COLORS.umbrella, 8)
  for (const angle of STOOL_ANGLES) {
    const stool: UnitPoint = [point[0] + Math.cos(angle) * 0.4, point[1] + Math.sin(angle) * 0.4]
    lathe(parts.structure, stool, [{ radius: 0.07, height: 0 }, { radius: 0.06, height: 0.3 }, { radius: 0.11, height: 0.32 }, { radius: 0, height: 0.32 }], 6, COLORS.stool)
  }
}

function addIceCreamStand(parts: PocketParts) {
  const space = localSpace(ICE_CREAM_CENTRE, 0)
  prism(parts.structure, frameAt(ICE_CREAM_CENTRE, 0.28, 0.24), 0, 0.85, COLORS.iceCreamWall, COLORS.iceCreamWall)
  prism(parts.structure, frameAt(ICE_CREAM_CENTRE, 0.33, 0.29), 0.85, 0.92, COLORS.iceCreamRoof, COLORS.iceCreamRoof)
  box(parts.structure, space, { along: 0, across: -0.252, halfLength: 0.17, halfWidth: 0.012, bottom: 0.4, top: 0.7 }, COLORS.window)
  lathe(parts.structure, ICE_CREAM_CENTRE, [{ radius: 0, height: 0.92 }, { radius: 0.11, height: 1.22 }], 8, COLORS.cone)
  blob(parts.structure, ICE_CREAM_CENTRE, 1.3, 0.13, 0.11, COLORS.scoops[0], 8)
  blob(parts.structure, ICE_CREAM_CENTRE, 1.45, 0.11, 0.1, COLORS.scoops[1], 8)
  blob(parts.structure, ICE_CREAM_CENTRE, 1.57, 0.035, 0.035, COLORS.cherry, 5)
}

export function addKiosks(parts: PocketParts) {
  asEntity('building', () => addCafe(parts))
  asEntity('kiosk', () => {
    addIceCreamStand(parts)
    for (const table of CAFE_TABLES) addCafeTable(parts, table)
  })
}
