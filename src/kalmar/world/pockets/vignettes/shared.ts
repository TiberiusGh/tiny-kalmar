import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addPad, LAWN_LIFT } from '../../decor'
import { box, localSpace } from '../../propShapes'
import type { PocketKit, PocketParts, WaterBodyDefinition } from '../../pocketKit'

const TABLE_WOOD = new Color('#b08358')
const TABLE_DARK = new Color('#8a5f3c')
const BIRCH_TRUNK = new Color('#ece8dc')
const BIRCH_MARK = new Color('#3b3a38')
const BIRCH_LEAVES = ['#9cc65a', '#86b84c', '#b2d06a'].map((hex) => new Color(hex))
const BALE_STRAW = new Color('#e2c26a')
const BALE_BAND = new Color('#b8913c')
const BLANKET_CELLS = 3

export function vignette(flatRadius: number, build: PocketKit['build'], waterBodies: WaterBodyDefinition[] = []): PocketKit {
  return { build, flatRadius, waterBodies, places: {} }
}

export function addPicnicTable(structure: TriangleSoup, centre: UnitPoint, headingDegrees = 0, halfLength = 0.6) {
  const space = localSpace(centre, headingDegrees)
  box(structure, space, { along: 0, across: 0, halfLength, halfWidth: 0.25, bottom: 0.46, top: 0.52 }, TABLE_WOOD)
  for (const side of [-1, 1]) {
    box(structure, space, { along: 0, across: side * 0.42, halfLength: halfLength - 0.05, halfWidth: 0.09, bottom: 0.27, top: 0.31 }, TABLE_WOOD)
    for (const end of [-1, 1]) box(structure, space, { along: end * (halfLength - 0.15), across: side * 0.25, halfLength: 0.035, halfWidth: 0.2, bottom: 0, top: 0.46 }, TABLE_DARK)
  }
}

export function addBlanket(details: TriangleSoup, centre: UnitPoint, headingDegrees: number, colors: [Color, Color]) {
  const space = localSpace(centre, headingDegrees)
  const cellSize = 0.28
  for (let column = 0; column < BLANKET_CELLS; column++) {
    for (let row = 0; row < BLANKET_CELLS; row++) {
      const along = (column - 1) * cellSize * 2
      const across = (row - 1) * cellSize * 2
      addPad(details, space.frame(along, across, cellSize, cellSize), LAWN_LIFT + 0.02, colors[(column + row) % 2])
    }
  }
}

export function addBirch(parts: PocketParts, point: UnitPoint, seed: number) {
  const leaves = BIRCH_LEAVES[seed % BIRCH_LEAVES.length]
  lathe(parts.structure, point, [{ radius: 0.09, height: 0 }, { radius: 0.06, height: 2 }], 6, BIRCH_TRUNK)
  for (const height of [0.4, 0.9, 1.4]) lathe(parts.structure, point, [{ radius: 0.092 - height * 0.015, height }, { radius: 0.09 - height * 0.015, height: height + 0.07 }], 6, BIRCH_MARK, 0.5)
  lathe(parts.structure, point, [{ radius: 0.15, height: 1.5 }, { radius: 0.55, height: 1.85 }, { radius: 0.5, height: 2.3 }, { radius: 0.25, height: 2.65 }, { radius: 0, height: 2.8 }], 7, leaves)
}

export function addRoundBale(structure: TriangleSoup, point: UnitPoint, bottom = 0) {
  lathe(structure, point, [{ radius: 0.4, height: bottom }, { radius: 0.4, height: bottom + 0.55 }, { radius: 0, height: bottom + 0.55 }], 8, BALE_STRAW)
  lathe(structure, point, [{ radius: 0.405, height: bottom + 0.15 }, { radius: 0.405, height: bottom + 0.22 }], 8, BALE_BAND)
  lathe(structure, point, [{ radius: 0.405, height: bottom + 0.33 }, { radius: 0.405, height: bottom + 0.4 }], 8, BALE_BAND)
}
