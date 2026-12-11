import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'
import { localSpace, rod, type LocalSpace } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { blob } from './shapes'

const CLOWN_POSITION: UnitPoint = [-1.25, 1.5]
const FACING_HEADING_DEGREES = 315

const COLORS = {
  jacket: new Color('#c8302f'),
  trousers: new Color('#3a5fc8'),
  shoes: new Color('#f5c542'),
  white: new Color('#f6efe6'),
  hair: new Color('#f08a2b'),
  nose: new Color('#d9302f'),
  black: new Color('#1f1f1f'),
  button: new Color('#f5c542'),
  bowTie: new Color('#f5c542'),
}

function addLegs(soup: TriangleSoup, space: LocalSpace) {
  for (const side of [-1, 1]) {
    blob(soup, space.point(0.1, side * 0.22), 0.1, 0.24, 0.11, COLORS.shoes)
    blob(soup, space.point(0, side * 0.22), 0.4, 0.17, 0.3, COLORS.trousers)
  }
}

function addJacket(soup: TriangleSoup, space: LocalSpace) {
  blob(soup, space.point(0, 0), 1.1, 0.48, 0.58, COLORS.jacket)
  blob(soup, space.point(0, 0), 1.64, 0.36, 0.09, COLORS.white)
  for (const height of [0.9, 1.1, 1.3]) blob(soup, space.point(0.44, 0), height, 0.055, 0.055, COLORS.button, 5)
  for (const side of [-1, 1]) blob(soup, space.point(0.4, side * 0.13), 1.5, 0.1, 0.07, COLORS.bowTie, 6)
}

function addArms(soup: TriangleSoup, space: LocalSpace) {
  const wavingHand = space.position(0.1, 0.85, 2.0)
  const restingHand = space.position(0.2, -0.75, 0.85)
  rod(soup, space.position(0, 0.47, 1.4), wavingHand, 0.1, COLORS.jacket, 6)
  rod(soup, space.position(0, -0.47, 1.4), restingHand, 0.1, COLORS.jacket, 6)
  blob(soup, space.point(0.1, 0.85), 2.02, 0.14, 0.14, COLORS.white, 6)
  blob(soup, space.point(0.2, -0.75), 0.82, 0.14, 0.14, COLORS.white, 6)
}

function addFace(soup: TriangleSoup, space: LocalSpace) {
  blob(soup, space.point(0, 0), 1.95, 0.28, 0.31, COLORS.white)
  blob(soup, space.point(0.27, 0), 1.9, 0.075, 0.075, COLORS.nose, 6)
  blob(soup, space.point(0.25, 0), 1.76, 0.1, 0.035, COLORS.nose, 6)
  for (const side of [-1, 1]) {
    blob(soup, space.point(0.23, side * 0.1), 2.0, 0.035, 0.045, COLORS.black, 5)
    blob(soup, space.point(0, side * 0.3), 1.95, 0.12, 0.11, COLORS.hair, 6)
  }
}

function addHat(soup: TriangleSoup, space: LocalSpace) {
  const centre = space.point(0, 0)
  lathe(
    soup,
    centre,
    [
      { radius: 0.4, height: 2.2 },
      { radius: 0.4, height: 2.25 },
      { radius: 0.22, height: 2.25 },
      { radius: 0.22, height: 2.7 },
      { radius: 0.2, height: 2.72 },
      { radius: 0, height: 2.72 },
    ],
    10,
    COLORS.black,
  )
  lathe(
    soup,
    centre,
    [
      { radius: 0.225, height: 2.26 },
      { radius: 0.225, height: 2.4 },
    ],
    10,
    COLORS.jacket,
  )
}

export function addInflatableClown(parts: PocketParts) {
  asEntity('inflatable', () => {
    const space = localSpace(CLOWN_POSITION, FACING_HEADING_DEGREES)
    addLegs(parts.structure, space)
    addJacket(parts.structure, space)
    addArms(parts.structure, space)
    addFace(parts.structure, space)
    addHat(parts.structure, space)
  })
}
