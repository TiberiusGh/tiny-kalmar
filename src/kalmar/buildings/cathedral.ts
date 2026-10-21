import { asEntity } from '../world/sceneEntities'
import { Color } from 'three'
import { addCornerTower } from './cathedralTowers'
import { addEntablature, addFacades, BODY_HEIGHT, OCHRE, PLINTH_HEIGHT, TOWER_HALF_SIZE } from './cathedralFacade'
import { rectangleRing, type OrientedFrame } from './orientedFrame'
import { constantHeight, hippedRoof, wallBand } from './primitives'
import type { TriangleSoup } from './triangleSoup'

const PLINTH = new Color('#81745f')
const SLATE = new Color('#5f5852')
const SINK_DEPTH = 0.3
const ROOF_RISE = 1.5
const ROOF_OVERHANG = 0.1

function addTowers(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame) {
  const alongOffset = bodyFrame.halfLength - TOWER_HALF_SIZE
  const acrossOffset = bodyFrame.halfWidth - TOWER_HALF_SIZE
  for (const alongSign of [-1, 1]) {
    for (const acrossSign of [-1, 1]) addCornerTower(structure, details, bodyFrame, alongSign * alongOffset, acrossSign * acrossOffset)
  }
}

export function addCathedral(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame) {
  asEntity('building', () => {
    const bodyRing = rectangleRing(bodyFrame)
    wallBand(structure, bodyRing, constantHeight(-SINK_DEPTH), constantHeight(PLINTH_HEIGHT), PLINTH)
    wallBand(structure, bodyRing, constantHeight(PLINTH_HEIGHT), constantHeight(BODY_HEIGHT), OCHRE)
    hippedRoof(structure, bodyFrame, BODY_HEIGHT, ROOF_RISE, ROOF_OVERHANG, SLATE)
    addEntablature(structure, bodyFrame)
    addFacades(structure, details, bodyFrame)
    addTowers(structure, details, bodyFrame)
  })
}
