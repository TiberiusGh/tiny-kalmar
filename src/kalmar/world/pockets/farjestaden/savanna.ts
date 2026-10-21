import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addPad, frameAt, SAND_LIFT } from '../../decor'
import { addFence } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { box, localSpace, rod } from '../../propShapes'
import { penOutline, ZEBRA_PEN } from './enclosures'
import { blob } from './shapes'

const ACACIA_OFFSET: UnitPoint = [0.35, 0.3]
const GRASS_TUFT_OFFSETS: UnitPoint[] = [[-0.8, 0.5], [-0.35, 0.58], [0.1, -0.6], [0.5, -0.55], [-0.85, -0.3]]

const COLORS = {
  sand: new Color('#d8c288'),
  trunk: new Color('#6e5238'),
  canopy: new Color('#8a9a45'),
  tuft: new Color('#c9b45c'),
  trough: new Color('#8a5a35'),
  water: new Color('#4fa3b8'),
  hay: new Color('#d9b84a'),
}

function addAcacia(parts: PocketParts) {
  const base: UnitPoint = [ZEBRA_PEN.centre[0] + ACACIA_OFFSET[0], ZEBRA_PEN.centre[1] + ACACIA_OFFSET[1]]
  const space = localSpace(base, 0)
  rod(parts.structure, space.position(0, 0, 0), space.position(0.05, 0, 0.55), 0.045, COLORS.trunk, 5)
  rod(parts.structure, space.position(0.05, 0, 0.5), space.position(0.3, 0.12, 0.75), 0.03, COLORS.trunk, 4)
  rod(parts.structure, space.position(0.05, 0, 0.5), space.position(-0.2, -0.1, 0.72), 0.03, COLORS.trunk, 4)
  blob(parts.structure, space.point(0.3, 0.12), 0.8, 0.34, 0.1, COLORS.canopy, 7)
  blob(parts.structure, space.point(-0.2, -0.1), 0.77, 0.3, 0.09, COLORS.canopy, 7)
  blob(parts.structure, space.point(0.05, 0), 0.9, 0.32, 0.1, COLORS.canopy, 7)
}

function addGrassTufts(parts: PocketParts) {
  for (const offset of GRASS_TUFT_OFFSETS) {
    const space = localSpace([ZEBRA_PEN.centre[0] + offset[0], ZEBRA_PEN.centre[1] + offset[1]], 0)
    for (const lean of [-0.06, 0, 0.06]) rod(parts.structure, space.position(lean, 0, 0), space.position(lean * 2.5, lean, 0.22), 0.008, COLORS.tuft, 3)
  }
}

function addTrough(parts: PocketParts) {
  const space = localSpace([ZEBRA_PEN.centre[0] - 0.1, ZEBRA_PEN.centre[1] + 0.62], 0)
  box(parts.structure, space, { along: 0, across: 0, halfLength: 0.3, halfWidth: 0.1, bottom: 0, top: 0.14 }, COLORS.trough, COLORS.water)
  blob(parts.structure, space.point(0.7, 0), 0.1, 0.2, 0.12, COLORS.hay, 6)
}

export function addZebraSavanna(parts: PocketParts) {
  addPad(parts.details, frameAt(ZEBRA_PEN.centre, ZEBRA_PEN.halfEast, ZEBRA_PEN.halfNorth), SAND_LIFT, COLORS.sand)
  addFence(parts.structure, penOutline(ZEBRA_PEN), 'wood')
  addAcacia(parts)
  addGrassTufts(parts)
  addTrough(parts)
}
