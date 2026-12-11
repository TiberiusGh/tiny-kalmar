import { Color } from 'three'
import { hippedRoof, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { asEntity } from '../../sceneEntities'
import { box, localSpace, tiltedSlat } from '../../propShapes'
import { addFaceLabel } from '../../signLabels'

const BUILDING_CENTRE: UnitPoint = [-3.9, -1.45]
const HALF_LENGTH = 0.95
const HALF_WIDTH = 0.5
const WALL_HEIGHT = 1.15
const WINDOW_ALONGS = [-0.5, 0, 0.5]
const BATTEN_ALONGS = [-0.8, -0.25, 0.25, 0.8]
const SOUTH_BATTEN_ALONGS = [-0.8, -0.5, -0.2, 0.2, 0.5, 0.8]
const AWNING_STRIPE_ALONGS = [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6]

const COLORS = {
  wall: new Color('#e3c46e'),
  batten: new Color('#cdaa52'),
  roof: new Color('#3a332d'),
  frame: new Color('#f4f1e8'),
  glass: new Color('#27415c'),
  counter: new Color('#8a5a35'),
  door: new Color('#6b4a33'),
  board: new Color('#2f6b45'),
  boardTrim: new Color('#e3c46e'),
  awning: [new Color('#c8302f'), new Color('#f4f1e8')],
}

function addWindow(parts: PocketParts, along: number) {
  const space = localSpace(BUILDING_CENTRE, 0)
  box(parts.structure, space, { along, across: HALF_WIDTH + 0.015, halfLength: 0.2, halfWidth: 0.015, bottom: 0.38, top: 0.78 }, COLORS.frame)
  box(parts.structure, space, { along, across: HALF_WIDTH + 0.04, halfLength: 0.15, halfWidth: 0.012, bottom: 0.44, top: 0.74 }, COLORS.glass)
  box(parts.structure, space, { along, across: HALF_WIDTH + 0.09, halfLength: 0.22, halfWidth: 0.06, bottom: 0.34, top: 0.38 }, COLORS.counter)
}

function addAwning(parts: PocketParts) {
  AWNING_STRIPE_ALONGS.forEach((along, index) => {
    const stripeSpace = localSpace([BUILDING_CENTRE[0] + along, BUILDING_CENTRE[1]], 0)
    tiltedSlat(parts.structure, stripeSpace, 0.1, [HALF_WIDTH + 0.4, 0.84], [HALF_WIDTH + 0.02, 0.97], 0.03, COLORS.awning[index % COLORS.awning.length])
  })
}

function addBattens(parts: PocketParts) {
  const space = localSpace(BUILDING_CENTRE, 0)
  for (const along of BATTEN_ALONGS)
    box(parts.structure, space, { along, across: HALF_WIDTH + 0.012, halfLength: 0.03, halfWidth: 0.012, bottom: 0, top: WALL_HEIGHT }, COLORS.batten)
  for (const along of SOUTH_BATTEN_ALONGS)
    box(parts.structure, space, { along, across: -HALF_WIDTH - 0.012, halfLength: 0.03, halfWidth: 0.012, bottom: 0, top: WALL_HEIGHT }, COLORS.batten)
}

function addDoor(parts: PocketParts) {
  const space = localSpace(BUILDING_CENTRE, 0)
  box(parts.structure, space, { along: HALF_LENGTH + 0.012, across: 0, halfLength: 0.012, halfWidth: 0.2, bottom: 0, top: 0.85 }, COLORS.door)
}

interface NameBoard {
  along: number
  across: number
  halfLength: number
  halfWidth: number
  faceAlong: number
  faceAcross: number
  labelWidth: number
}

const NAME_BOARDS: NameBoard[] = [
  { along: 0, across: HALF_WIDTH + 0.06, halfLength: 0.8, halfWidth: 0.04, faceAlong: 0, faceAcross: 1, labelWidth: 1.45 },
  { along: -HALF_LENGTH - 0.12, across: 0, halfLength: 0.04, halfWidth: 0.42, faceAlong: -1, faceAcross: 0, labelWidth: 0.78 },
]

function addNameBoard(parts: PocketParts, board: NameBoard) {
  const space = localSpace(BUILDING_CENTRE, 0)
  const { along, across, halfLength, halfWidth } = board
  box(parts.structure, space, { along, across, halfLength, halfWidth, bottom: 1.0, top: 1.62 }, COLORS.board, COLORS.boardTrim)
  box(parts.structure, space, { along, across, halfLength, halfWidth, bottom: 1.62, top: 1.68 }, COLORS.boardTrim)
  addFaceLabel(parts.labels, space, {
    text: 'Ölands Djurpark',
    along: along + board.faceAlong * (halfLength + 0.002),
    across: across + board.faceAcross * (halfWidth + 0.002),
    height: 1.31,
    faceAlong: board.faceAlong,
    faceAcross: board.faceAcross,
    width: board.labelWidth,
    style: 'board',
  })
}

export function addTicketBuilding(parts: PocketParts) {
  asEntity('building', () => {
    prism(parts.structure, frameAt(BUILDING_CENTRE, HALF_LENGTH, HALF_WIDTH), 0, WALL_HEIGHT, COLORS.wall, COLORS.wall)
    hippedRoof(parts.structure, frameAt(BUILDING_CENTRE, HALF_LENGTH, HALF_WIDTH), WALL_HEIGHT, 0.45, 0.15, COLORS.roof)
    addBattens(parts)
    for (const along of WINDOW_ALONGS) addWindow(parts, along)
    addAwning(parts)
    addDoor(parts)
    for (const board of NAME_BOARDS) addNameBoard(parts, board)
  })
}
