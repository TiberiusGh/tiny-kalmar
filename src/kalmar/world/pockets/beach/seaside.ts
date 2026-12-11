import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import { addPlacedGeometry } from '../../../ground/rocks'
import { reedClump } from '../../../ground/wildPlants'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addLampPost, addMeadowGrass, addPicnicTable, addTrees, frameAt } from '../../decor'
import { addJetty, addLane } from '../../furniture'
import { addHouseRow } from '../../houseRows'
import type { PocketParts } from '../../pocketKit'

const LANE_HALF_WIDTH = 0.75
export const PIER_START: UnitPoint = [2.2, 0]
export const PIER_END: UnitPoint = [6.2, 0]
const PAVILION_CENTRE: UnitPoint = [6.3, 0]
const PAVILION_ROOF_RADIUS = 0.78
export const PIER_WALKABLE_END: UnitPoint = [PAVILION_CENTRE[0] - PAVILION_ROOF_RADIUS, PAVILION_CENTRE[1]]
const SANDCASTLE_CENTRE: UnitPoint = [1.7, -2.6]
const REED_SEED = 9150
const REED_SPOTS: UnitPoint[] = [
  [3, 3.6],
  [3.2, 4],
  [3, 4.4],
  [3.1, -4.2],
  [3, -4.7],
  [3.2, -5.1],
]

const COLORS = {
  pavilionWall: new Color('#e9e3d2'),
  pavilionRoof: new Color('#7a3b2c'),
  sandcastle: new Color('#d8bd8c'),
}

const LANES: UnitPoint[][] = [
  [
    [-5.95, 0.65],
    [-2, 0.5],
    [-0.5, 0],
    [2.2, 0],
  ],
  [
    [-0.7, 5.9],
    [-0.6, 3],
    [-0.5, 0],
  ],
]

function addPavilion(parts: PocketParts) {
  lathe(
    parts.structure,
    PAVILION_CENTRE,
    [
      { radius: 0.62, height: 0.04 },
      { radius: 0.6, height: 0.7 },
      { radius: PAVILION_ROOF_RADIUS, height: 0.74 },
      { radius: 0.74, height: 0.8 },
      { radius: 0, height: 1.35 },
    ],
    10,
    COLORS.pavilionRoof,
  )
  lathe(
    parts.structure,
    PAVILION_CENTRE,
    [
      { radius: 0.62, height: 0.04 },
      { radius: 0.6, height: 0.7 },
    ],
    10,
    COLORS.pavilionWall,
  )
}

function addSandcastle(parts: PocketParts) {
  asEntity('sandcastle', () => addSandcastleShapes(parts))
}

function addSandcastleShapes(parts: PocketParts) {
  lathe(
    parts.structure,
    SANDCASTLE_CENTRE,
    [
      { radius: 0.5, height: 0 },
      { radius: 0.4, height: 0.3 },
      { radius: 0.15, height: 0.5 },
      { radius: 0, height: 0.55 },
    ],
    8,
    COLORS.sandcastle,
  )
  for (const offset of [-0.55, 0.55]) {
    lathe(
      parts.structure,
      [SANDCASTLE_CENTRE[0], SANDCASTLE_CENTRE[1] + offset],
      [
        { radius: 0.22, height: 0 },
        { radius: 0.15, height: 0.3 },
        { radius: 0, height: 0.36 },
      ],
      6,
      COLORS.sandcastle,
    )
  }
}

function addReeds(parts: PocketParts) {
  REED_SPOTS.forEach((spot, index) => addPlacedGeometry(parts.plants, spot, reedClump(REED_SEED + index), REED_SEED + index))
}

function addRedTimberHouses(parts: PocketParts) {
  addHouseRow(parts, { start: [-4.2, -3.2], headingDegrees: 90, widths: [1.6, 1.4], depth: 1.1, levels: [1, 2], palette: 'falu' })
  addHouseRow(parts, { start: [-4.2, 1.6], headingDegrees: 90, widths: [1.4, 1.4], depth: 1.1, levels: [2, 1], palette: 'falu' })
}

export function addSeaside(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'flagstone'))
  asEntity('jetty', () => {
    addJetty(parts.structure, PIER_START, PIER_END, 0.4)
    addPavilion(parts)
  })
  addSandcastle(parts)
  addReeds(parts)
  addRedTimberHouses(parts)
  addBench(parts.structure, [1.0, 2.6], 270)
  addPicnicTable(parts.structure, [0.5, 4.75], 90)
  addBench(parts.structure, [1.0, -1.2], 270)
  addLampPost(parts.structure, [0.6, 1.4])
  addLampPost(parts.structure, [0.6, -3.6])
  addTrees(
    parts,
    [
      [-2.6, -5],
      [-2.8, 5],
      [-2.4, 2.8],
    ],
    9100,
  )
  addMeadowGrass(parts, frameAt([-2, -2.6], 1, 2), 30, 9101)
}
