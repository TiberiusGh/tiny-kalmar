import { Color } from 'three'
import { lathe } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { addBench, addDiscPad, addMeadowGrass, addTrees, frameAt, PLAZA_LIFT } from '../decor'
import { addLane, addSignpost } from '../furniture'
import { addHouseRow } from '../houseRows'
import type { PocketKit, PocketParts, WaterBodyDefinition } from '../pocketKit'

const ARENA_ENTRANCE: UnitPoint = [5.5, -0.1]
const FREDRIKSSKANS_ENTRANCE: UnitPoint = [-0.8, 5.5]
const ANGO_ENTRANCE: UnitPoint = [-4.5, -3.2]
const CENTRE: UnitPoint = [0, 0]
const LANES: UnitPoint[][] = [
  [ARENA_ENTRANCE, [3, 0.1], CENTRE],
  [FREDRIKSSKANS_ENTRANCE, [-0.5, 3.2], CENTRE],
  [ANGO_ENTRANCE, [-2.6, -1.4], CENTRE],
]
const CANAL: WaterBodyDefinition = { points: [[-2.6, -6.3], [0.6, -5.2], [3.6, -4.2], [6.2, -2.6]], radii: [0.7, 0.7, 0.7, 0.7] }
const BOULDER_CENTRE: UnitPoint = [0.9, 0.9]
const BOULDER_COLOR = new Color('#8e8f93')
const BOULDER_DARK_COLOR = new Color('#6f7378')
const SMALL_STONE_COLOR = new Color('#a3a39e')
const GRAVEL_COLOR = new Color('#cbb98e')
const SMALL_STONE_ANGLES_DEGREES = [0, 30, 60, 90, 120]
const SMALL_STONE_DISTANCE = 0.85
const OAKS: UnitPoint[] = [[-5.6, -0.8], [-3, 4.9], [3.2, -2.4], [5.3, 3], [-1.2, -3], [1.5, 5.6], [-5.4, 4.2]]

function addBoulder(parts: PocketParts) {
  lathe(parts.structure, BOULDER_CENTRE, [{ radius: 0.6, height: -0.1 }, { radius: 0.66, height: 0.3 }, { radius: 0.5, height: 0.75 }, { radius: 0.22, height: 1.05 }, { radius: 0, height: 1.12 }], 7, BOULDER_COLOR)
  lathe(parts.structure, [BOULDER_CENTRE[0] - 0.25, BOULDER_CENTRE[1] - 0.2], [{ radius: 0.3, height: -0.1 }, { radius: 0.3, height: 0.3 }, { radius: 0, height: 0.42 }], 6, BOULDER_DARK_COLOR)
  for (const angleDegrees of SMALL_STONE_ANGLES_DEGREES) {
    const angle = (angleDegrees * Math.PI) / 180
    const stoneCentre: UnitPoint = [BOULDER_CENTRE[0] + Math.cos(angle) * SMALL_STONE_DISTANCE, BOULDER_CENTRE[1] + Math.sin(angle) * SMALL_STONE_DISTANCE]
    lathe(parts.structure, stoneCentre, [{ radius: 0.16, height: -0.05 }, { radius: 0.14, height: 0.12 }, { radius: 0, height: 0.2 }], 5, SMALL_STONE_COLOR)
  }
}

function addFarmstead(parts: PocketParts) {
  addHouseRow(parts, { start: [-3.9, 0.4], headingDegrees: 90, widths: [1.8, 1.4], depth: 1.2, levels: [2, 1], palette: 'falu' })
  addHouseRow(parts, { start: [2, 3], headingDegrees: 0, widths: [2.6], depth: 1.2, levels: [1], palette: 'falu' })
}

function build(parts: PocketParts) {
  LANES.forEach((points) => addLane(parts.details, points, 0.7, 'gravel'))
  addDiscPad(parts.details, CENTRE, 1.6, PLAZA_LIFT, GRAVEL_COLOR)
  addBoulder(parts)
  addFarmstead(parts)
  addTrees(parts, OAKS, 8400)
  addBench(parts.structure, [-1.5, 1.2], 90)
  addSignpost(parts.structure, [1.8, -1.1], 0)
  addMeadowGrass(parts, frameAt([-2.4, -4], 1.5, 0.8), 30, 8410)
}

export const stenso: PocketKit = {
  build,
  flatRadius: 6.5,
  waterBodies: [CANAL],
  places: {},
  walkRoutes: LANES,
}
