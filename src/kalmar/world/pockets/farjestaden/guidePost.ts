import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'
import { localSpace, polygonBoard } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { addFaceLabel } from '../../signLabels'

const GUIDE_POST_POSITION: UnitPoint = [-0.85, -0.55]
const BOARD_LENGTH = 0.62
const BOARD_HEIGHT = 0.2
const BOARD_TOP_START = 1.85
const BOARD_STEP = 0.27
const BOARD_OUTLINE: [number, number][] = [
  [-0.05, -0.02],
  [BOARD_LENGTH, -0.02],
  [BOARD_LENGTH + 0.1, 0],
  [BOARD_LENGTH, 0.02],
  [-0.05, 0.02],
]

const COLORS = { post: new Color('#6b4a33'), board: new Color('#e3c46e') }

const DESTINATIONS = [
  { text: 'Tigrar', headingDegrees: 115 },
  { text: 'Vattenland', headingDegrees: 45 },
  { text: 'Äppelmasken', headingDegrees: -45 },
]

function addBoard(parts: PocketParts, text: string, headingDegrees: number, index: number) {
  const space = localSpace(GUIDE_POST_POSITION, headingDegrees)
  const bottom = BOARD_TOP_START - index * BOARD_STEP
  polygonBoard(parts.structure, space, BOARD_OUTLINE, bottom, bottom + BOARD_HEIGHT, COLORS.board)
  for (const side of [-1, 1]) {
    addFaceLabel(parts.labels, space, {
      text,
      along: BOARD_LENGTH / 2,
      across: side * 0.02,
      height: bottom + BOARD_HEIGHT / 2,
      faceAlong: 0,
      faceAcross: side,
      width: BOARD_LENGTH - 0.1,
      style: 'board',
    })
  }
}

export function addGuidePost(parts: PocketParts) {
  asEntity('guidePost', () => {
    lathe(
      parts.structure,
      GUIDE_POST_POSITION,
      [
        { radius: 0.07, height: 0 },
        { radius: 0.055, height: 2.1 },
        { radius: 0, height: 2.15 },
      ],
      6,
      COLORS.post,
    )
    DESTINATIONS.forEach(({ text, headingDegrees }, index) => addBoard(parts, text, headingDegrees, index))
  })
}
