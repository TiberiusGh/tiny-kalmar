import { Color } from 'three'
import { circleRing } from '../../../buildings/orientedFrame'
import { lathe, surfacePoint } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { PocketParts } from '../../pocketKit'
import { localSpace, rod } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { MONKEY_ISLAND } from './enclosures'

const MOUND_SEGMENTS = 12
const TREE_TOP_HEIGHT = 2.0
const BRANCHES: [number, number, number][] = [
  [0.22, 0.1, 1.85],
  [-0.18, -0.14, 1.8],
  [0.06, -0.24, 2.0],
  [-0.12, 0.22, 1.95],
]
const BRANCH_LENGTH_DOWN = 0.3

const COLORS = {
  earth: new Color('#8a6a4c'),
  grass: new Color('#6fae55'),
  deadWood: new Color('#7a6a58'),
}

function addMound(soup: TriangleSoup) {
  const { centre, baseRadius, topRadius, topHeight } = MONKEY_ISLAND
  lathe(
    soup,
    centre,
    [
      { radius: baseRadius, height: -0.05 },
      { radius: baseRadius - 0.02, height: topHeight * 0.5 },
      { radius: topRadius, height: topHeight },
    ],
    MOUND_SEGMENTS,
    COLORS.earth,
  )
  const rim = circleRing(centre, topRadius, MOUND_SEGMENTS, 0).map((point) => surfacePoint(point, topHeight))
  for (let segment = 1; segment < MOUND_SEGMENTS - 1; segment++) soup.addOutwardTriangle(rim[0], rim[segment], rim[segment + 1], COLORS.grass)
}

function addDeadTree(soup: TriangleSoup) {
  const { deadTree, topHeight } = MONKEY_ISLAND
  lathe(
    soup,
    deadTree,
    [
      { radius: 0.08, height: topHeight - 0.02 },
      { radius: 0.06, height: 1.1 },
      { radius: 0.035, height: TREE_TOP_HEIGHT },
    ],
    5,
    COLORS.deadWood,
  )
  const space = localSpace(deadTree, 0)
  for (const [along, across, height] of BRANCHES)
    rod(soup, space.position(0, 0, height - BRANCH_LENGTH_DOWN), space.position(along, across, height), 0.025, COLORS.deadWood, 4)
}

export function addMonkeyIsland(parts: PocketParts) {
  asEntity('island', () => {
    addMound(parts.structure)
    addDeadTree(parts.structure)
  })
}
