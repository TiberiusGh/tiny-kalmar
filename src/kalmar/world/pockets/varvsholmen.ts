import { Color } from 'three'
import { addDoor, addWindowRow } from '../../buildings/facade'
import { buildingFootprints } from '../../buildings/footprints'
import { rectangleRing } from '../../buildings/orientedFrame'
import { hippedRoof, prism } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { addDiscPad, addLampPost, addMeadowGrass, addPad, addTrees, frameAt, LAWN_LIFT, PLAZA_LIFT } from '../decor'
import { addBarrel, addCrates, addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'

const WALL_HEIGHT = 1.5
const CRANE_HEIGHT = 3.2
const CRANE_CENTRE: UnitPoint = [-4, -2.8]
const FALU_RED = new Color('#8e2f22')
const SHED_GREY = new Color('#9a9c9e')
const TIN_ROOF = new Color('#5e6266')
const WINDOW_TRIM = new Color('#f2eee5')
const DOOR = new Color('#3b2c26')
const CRANE_YELLOW = new Color('#e3b43a')
const HULL = new Color('#2f3b4a')
const HULL_BAND = new Color('#b8322a')
const CABIN = new Color('#f1ece0')
const STOCKS = new Color('#6b4f3a')
const SLIPWAY = new Color('#8a7a62')
const QUAY_STONE = new Color('#b9b3a5')

const HALLS: { centre: UnitPoint; halfLength: number; halfWidth: number; wall: Color }[] = [
  { centre: [-1, 4.6], halfLength: 2, halfWidth: 1.1, wall: FALU_RED },
  { centre: [3.6, 3.4], halfLength: 1.6, halfWidth: 1, wall: SHED_GREY },
]

const LANES: UnitPoint[][] = [
  [[-4.7, 2.8], [-2.4, 1.2], [0, 0]],
  [[-1.2, -5.4], [-0.8, -2.8], [0, 0]],
  [[4.7, -2.9], [2.4, -1.4], [0, 0]],
]

const WALK_ROUTES: UnitPoint[][] = [
  [[-4.7, 2.8], [-2.4, 1.2], [0, 0]],
  [[-1.2, -5.4], [-0.8, -2.8], [0, 0]],
  [[4.7, -2.9], [2.4, -1.4], [0, 0]],
]

function addHall(parts: PocketParts, hall: (typeof HALLS)[number]) {
  const frame = frameAt(hall.centre, hall.halfLength, hall.halfWidth)
  const [southWest, southEast, northEast, northWest] = rectangleRing(frame) as UnitPoint[]
  prism(parts.structure, frame, -0.2, WALL_HEIGHT, hall.wall, hall.wall)
  hippedRoof(parts.structure, frame, WALL_HEIGHT, 0.6, 0.12, TIN_ROOF)
  addWindowRow(parts.details, southWest, southEast, { bottomHeight: 0.8, width: 0.3, height: 0.4, spacing: 0.9 }, 1)
  addWindowRow(parts.details, northEast, northWest, { bottomHeight: 0.8, width: 0.3, height: 0.4, spacing: 0.9 })
  addDoor(parts.details, southWest, southEast, 0.5, 0.8, 1.1, DOOR)
  prism(parts.details, frameAt(hall.centre, hall.halfLength + 0.02, hall.halfWidth + 0.02), WALL_HEIGHT - 0.1, WALL_HEIGHT, WINDOW_TRIM, WINDOW_TRIM)
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
}

function addGantryCrane(parts: PocketParts) {
  const [east, north] = CRANE_CENTRE
  for (const side of [-1.5, 1.5]) prism(parts.structure, frameAt([east, north + side], 0.2, 0.15), 0, CRANE_HEIGHT, CRANE_YELLOW, CRANE_YELLOW)
  prism(parts.structure, frameAt(CRANE_CENTRE, 0.25, 1.65), CRANE_HEIGHT, CRANE_HEIGHT + 0.3, CRANE_YELLOW, CRANE_YELLOW)
  prism(parts.structure, frameAt([east, north + 0.4], 0.3, 0.3), CRANE_HEIGHT + 0.3, CRANE_HEIGHT + 0.8, FALU_RED, FALU_RED)
}

function addShipOnStocks(parts: PocketParts) {
  const [east, north] = CRANE_CENTRE
  addPad(parts.details, frameAt(CRANE_CENTRE, 2, 0.9), LAWN_LIFT, SLIPWAY)
  for (const along of [-1.2, 0, 1.2]) prism(parts.structure, frameAt([east + along, north], 0.12, 0.5), 0, 0.3, STOCKS, STOCKS)
  prism(parts.structure, frameAt(CRANE_CENTRE, 1.7, 0.6), 0.3, 1.1, HULL, HULL_BAND)
  prism(parts.structure, frameAt([east - 0.5, north], 0.6, 0.4), 1.1, 1.7, CABIN, CABIN)
  prism(parts.structure, frameAt([east - 0.8, north], 0.15, 0.15), 1.7, 2.3, HULL_BAND, HULL_BAND)
  parts.footprints.push(...buildingFootprints(rectangleRing(frameAt(CRANE_CENTRE, 2, 1.7))))
}

function addQuayYard(parts: PocketParts) {
  addPad(parts.details, frameAt([3.4, -4.6], 2, 0.9), PLAZA_LIFT, QUAY_STONE)
  addCrates(parts.structure, [2.4, -4.2])
  addCrates(parts.structure, [3.2, -5.4])
  addBarrel(parts.structure, [3.3, -5.5])
  addLampPost(parts.structure, [1.6, -3.4])
  addLampPost(parts.structure, [-2.6, 2.8])
}

function build(parts: PocketParts) {
  for (const lane of LANES) addLane(parts.details, lane, 0.7, 'flagstone')
  addDiscPad(parts.details, [0, 0], 1.6, PLAZA_LIFT, QUAY_STONE)
  HALLS.forEach((hall) => addHall(parts, hall))
  addGantryCrane(parts)
  addShipOnStocks(parts)
  addQuayYard(parts)
  addTrees(parts, [[-5.6, 0.4], [5.4, 1], [3.2, 5.7]], 8800)
  addMeadowGrass(parts, frameAt([5, 0.6], 0.8, 0.8), 20, 8801)
}

export const varvsholmen: PocketKit = { build, flatRadius: 6.5, waterBodies: [], places: {}, walkRoutes: WALK_ROUTES }
