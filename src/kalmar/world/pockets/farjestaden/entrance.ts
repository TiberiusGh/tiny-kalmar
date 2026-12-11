import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { asEntity } from '../../sceneEntities'
import { addGuidePost } from './guidePost'
import { blob } from './shapes'
import { addTicketBuilding } from './ticketBuilding'

const GATE_CENTRE: UnitPoint = [-5.3, 0.2]
const GATE_POST_OFFSET = 0.95
const GATE_POST_HALF_SIZE = 0.13
const GATE_POST_HEIGHT = 1.75
const POTTED_CYPRESS_POSITIONS: UnitPoint[] = [
  [-5.85, 1.15],
  [-5.85, -0.75],
]

const COLORS = {
  post: new Color('#e3c46e'),
  postCap: new Color('#c8302f'),
  cypress: new Color('#2f5a34'),
  pot: new Color('#b5654a'),
}

function addGatePost(parts: PocketParts, north: number) {
  asEntity('gatePost', () => {
    const frame = frameAt([GATE_CENTRE[0], north], GATE_POST_HALF_SIZE, GATE_POST_HALF_SIZE)
    prism(parts.structure, frame, 0, GATE_POST_HEIGHT, COLORS.post, COLORS.postCap)
    prism(
      parts.structure,
      frameAt([GATE_CENTRE[0], north], GATE_POST_HALF_SIZE + 0.04, GATE_POST_HALF_SIZE + 0.04),
      GATE_POST_HEIGHT,
      GATE_POST_HEIGHT + 0.08,
      COLORS.postCap,
      COLORS.postCap,
    )
    blob(parts.structure, [GATE_CENTRE[0], north], GATE_POST_HEIGHT + 0.22, 0.14, 0.14, COLORS.postCap, 6)
  })
}

function addPottedCypress(parts: PocketParts, position: UnitPoint) {
  asEntity('planter', () => {
    lathe(
      parts.structure,
      position,
      [
        { radius: 0.2, height: 0 },
        { radius: 0.26, height: 0.1 },
        { radius: 0.28, height: 0.34 },
        { radius: 0.24, height: 0.34 },
      ],
      8,
      COLORS.pot,
    )
    lathe(
      parts.structure,
      position,
      [
        { radius: 0.2, height: 0.3 },
        { radius: 0.24, height: 0.55 },
        { radius: 0.2, height: 0.95 },
        { radius: 0.12, height: 1.4 },
        { radius: 0, height: 1.8 },
      ],
      7,
      COLORS.cypress,
    )
  })
}

export function addEntrance(parts: PocketParts) {
  for (const side of [-1, 1]) addGatePost(parts, GATE_CENTRE[1] + side * GATE_POST_OFFSET)
  addTicketBuilding(parts)
  for (const position of POTTED_CYPRESS_POSITIONS) addPottedCypress(parts, position)
  addGuidePost(parts)
}
