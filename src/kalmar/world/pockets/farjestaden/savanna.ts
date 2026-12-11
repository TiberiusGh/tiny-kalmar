import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addPad, frameAt, SAND_LIFT } from '../../decor'
import { addFence } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { box, localSpace, rod } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { ACACIA_TRUNK, penOutline, ZEBRA_PEN, ZEBRA_TROUGH } from './enclosures'
import { blob } from './shapes'

const GRASS_TUFT_OFFSETS: UnitPoint[] = [
  [-0.5, -0.87],
  [0.15, -0.87],
  [0.8, -0.87],
]

const COLORS = {
  sand: new Color('#d8c288'),
  trunk: new Color('#6e5238'),
  canopy: new Color('#8a9a45'),
  tuft: new Color('#c9b45c'),
  trough: new Color('#8a5a35'),
  water: new Color('#4fa3b8'),
}

function addAcacia(parts: PocketParts) {
  const space = localSpace(ACACIA_TRUNK, 0)
  asEntity('tree', () => {
    rod(parts.structure, space.position(0, 0, 0), space.position(0.04, 0, 1.6), 0.05, COLORS.trunk, 5)
    rod(parts.structure, space.position(0.04, 0, 1.5), space.position(0.3, 0.1, 1.78), 0.03, COLORS.trunk, 4)
    rod(parts.structure, space.position(0.04, 0, 1.5), space.position(-0.2, -0.12, 1.75), 0.03, COLORS.trunk, 4)
    blob(parts.structure, space.point(0.3, 0.1), 1.82, 0.36, 0.09, COLORS.canopy, 7)
    blob(parts.structure, space.point(-0.2, -0.12), 1.79, 0.3, 0.08, COLORS.canopy, 7)
    blob(parts.structure, space.point(0.04, 0), 1.92, 0.34, 0.1, COLORS.canopy, 7)
  })
}

function addGrassTuft(parts: PocketParts, offset: UnitPoint) {
  const space = localSpace([ZEBRA_PEN.centre[0] + offset[0], ZEBRA_PEN.centre[1] + offset[1]], 0)
  asEntity('grassTuft', () => {
    for (const lean of [-0.04, 0, 0.04]) rod(parts.structure, space.position(lean, 0, 0), space.position(lean * 2.5, lean, 0.22), 0.008, COLORS.tuft, 3)
  })
}

function addTrough(parts: PocketParts) {
  const { centre, halfLength, halfWidth } = ZEBRA_TROUGH
  asEntity('trough', () =>
    box(parts.structure, localSpace(centre, 0), { along: 0, across: 0, halfLength, halfWidth, bottom: 0, top: 0.14 }, COLORS.trough, COLORS.water),
  )
}

export function addZebraSavanna(parts: PocketParts) {
  addPad(parts.details, frameAt(ZEBRA_PEN.centre, ZEBRA_PEN.halfEast, ZEBRA_PEN.halfNorth), SAND_LIFT, COLORS.sand)
  addFence(parts.structure, penOutline(ZEBRA_PEN), 'wood')
  addAcacia(parts)
  for (const offset of GRASS_TUFT_OFFSETS) addGrassTuft(parts, offset)
  addTrough(parts)
}
