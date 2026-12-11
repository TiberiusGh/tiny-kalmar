import { asEntity } from './sceneEntities'
import { Color } from 'three'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import type { SignLabel } from './pocketKit'
import { addFaceLabel } from './signLabels'
import { box, localSpace } from './propShapes'
import { frameAt } from './decor'
import { recordSolid } from './solidFootprints'

const PLINTH_STONE = new Color('#9b958a')
const PLINTH_CAP = new Color('#b3ada0')
const PLINTH_HALF_DEPTH = 0.2
const PLINTH_HALF_WIDTH = 0.5
const PLAQUE_BOTTOM = 0.2
const PLAQUE_TOP = 0.78
const PLAQUE_WIDTH = 0.92

export interface LandmarkPlaque {
  labels: SignLabel[]
  text: string
}

export function addLandmarkPlaque(structure: TriangleSoup, point: UnitPoint, facingDegrees: number, plaque: LandmarkPlaque) {
  asEntity('plaque', () => {
    recordSolid('plaque', frameAt(point, PLINTH_HALF_DEPTH, PLINTH_HALF_WIDTH, facingDegrees))
    const space = localSpace(point, facingDegrees)
    box(
      structure,
      space,
      { along: 0, across: 0, halfLength: PLINTH_HALF_DEPTH + 0.05, halfWidth: PLINTH_HALF_WIDTH + 0.05, bottom: 0, top: PLAQUE_BOTTOM },
      PLINTH_STONE,
    )
    box(
      structure,
      space,
      { along: 0, across: 0, halfLength: PLINTH_HALF_DEPTH, halfWidth: PLINTH_HALF_WIDTH, bottom: PLAQUE_BOTTOM, top: PLAQUE_TOP },
      PLINTH_STONE,
    )
    box(
      structure,
      space,
      { along: 0, across: 0, halfLength: PLINTH_HALF_DEPTH + 0.04, halfWidth: PLINTH_HALF_WIDTH + 0.04, bottom: PLAQUE_TOP, top: PLAQUE_TOP + 0.08 },
      PLINTH_CAP,
    )
    addFaceLabel(plaque.labels, space, {
      text: plaque.text,
      along: PLINTH_HALF_DEPTH,
      across: 0,
      height: (PLAQUE_BOTTOM + PLAQUE_TOP) / 2,
      faceAlong: 1,
      faceAcross: 0,
      width: PLAQUE_WIDTH,
      style: 'plaque',
    })
  })
}
