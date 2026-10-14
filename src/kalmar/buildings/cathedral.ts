import { asEntity } from '../world/sceneEntities'
import { Color } from 'three'
import { addCornerTower } from './cathedralTowers'
import { addEndFacade, addSideWall, BODY_HEIGHT, PLINTH_HEIGHT, STONE } from './cathedralFacade'
import { rectangleRing, subFrame, type OrientedFrame } from './orientedFrame'
import { constantHeight, hippedRoof, prism, wallBand } from './primitives'
import type { TriangleSoup } from './triangleSoup'

const STUCCO = new Color('#edbb68')
const PLINTH = new Color('#81745f')
const SLATE = new Color('#4d4640')
const SINK_DEPTH = 0.3
const ROOF_RISE = 1.5
const ROOF_OVERHANG = 0.14
const TOWER_HALF_SIZE = 0.55
const SIDE_WALL_EDGES = [[1, 2], [3, 0]]

function addCornice(structure: TriangleSoup, bodyFrame: OrientedFrame) {
  const cornice = subFrame(bodyFrame, [0, 0], [bodyFrame.halfLength + 0.06, bodyFrame.halfWidth + 0.06])
  prism(structure, cornice, BODY_HEIGHT - 0.14, BODY_HEIGHT, STONE, STONE)
}

function addTowers(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame) {
  const alongOffset = bodyFrame.halfLength - TOWER_HALF_SIZE
  const acrossOffset = bodyFrame.halfWidth - TOWER_HALF_SIZE
  for (const alongSign of [-1, 1]) {
    addCornerTower(structure, details, bodyFrame, alongSign * alongOffset, -acrossOffset, true)
    addCornerTower(structure, details, bodyFrame, alongSign * alongOffset, acrossOffset, false)
  }
}

export function addCathedral(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame) {
  asEntity('building', () => {
    const bodyRing = rectangleRing(bodyFrame)
    wallBand(structure, bodyRing, constantHeight(-SINK_DEPTH), constantHeight(PLINTH_HEIGHT), PLINTH)
    wallBand(structure, bodyRing, constantHeight(PLINTH_HEIGHT), constantHeight(BODY_HEIGHT), STUCCO)
    hippedRoof(structure, bodyFrame, BODY_HEIGHT, ROOF_RISE, ROOF_OVERHANG, SLATE)
    addCornice(structure, bodyFrame)
    SIDE_WALL_EDGES.forEach(([startIndex, endIndex]) => addSideWall(details, bodyRing[startIndex], bodyRing[endIndex]))
    addEndFacade(structure, details, bodyFrame)
    addTowers(structure, details, bodyFrame)
  })
}
