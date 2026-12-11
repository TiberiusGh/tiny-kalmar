import { asEntity } from '../sceneEntities'
import { Color } from 'three'
import type { UnitPoint } from '../../sphericalGeometry'
import { addDiscPad, addMeadowGrass, addTrees, frameAt, PLAZA_LIFT } from '../decor'
import { addBoat, addFlagPole, addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addDeck, addParapets, addPiers } from './olandsBridge/deck'
import { addLamps } from './olandsBridge/lamps'
import { addMainlandDessiQuay } from './dessiQuays'

const GRAVEL_COLOR = new Color('#ecdcb4')
const ISLAND_END_LANE: UnitPoint[] = [
  [0, -6.4],
  [0, -3],
]
const MAINLAND_TREES: UnitPoint[] = [
  [-3, 5.6],
  [-5.2, 4.2],
]

function build(parts: PocketParts) {
  asEntity('bridge', () => {
    addDeck(parts.structure)
    addParapets(parts.structure)
    addPiers(parts.structure)
    addLamps(parts.structure)
  })
  addMainlandDessiQuay(parts)
  addLane(parts.details, ISLAND_END_LANE, 0.6, 'asphalt')
  addDiscPad(parts.details, [0, 6.7], 1.7, PLAZA_LIFT, GRAVEL_COLOR)
  addFlagPole(parts.structure, [2.2, 6])
  addBoat(parts.structure, [5.5, -1.4], 80, 1.6)
  addBoat(parts.structure, [-3.2, -1], 100, 1.4)
  addTrees(parts, MAINLAND_TREES, 4200)
  addMeadowGrass(parts, frameAt([0, 6.4], 4, 1), 40, 4301)
}

export const olandsBridge: PocketKit = {
  build,
  flatRadius: 7,
  waterBodies: [
    {
      points: [
        [-4.5, 0.6],
        [-1.8, 1],
        [1.8, 1],
        [4.5, 0.6],
      ],
      radii: [2.4, 4, 4, 2.4],
    },
    {
      points: [
        [1.8, 1.8],
        [4, 2.2],
        [5.5, 1.6],
      ],
      radii: [1.6, 2.4, 1.6],
    },
  ],
  places: {},
  walkRoutes: [
    [
      [0, -6.4],
      [0, 0],
      [0, 6.4],
    ],
    [
      [0, 6.4],
      [0, 0],
      [0, -6.4],
    ],
  ],
}
