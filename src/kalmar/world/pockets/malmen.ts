import type { UnitPoint } from '../../sphericalGeometry'
import { frameAt } from '../decor'
import { addLane, addSquare } from '../furniture'
import { addRealHouseRow, type RealHouseRow } from './realHouseRows'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addGardens } from './malmen/gardens'

const HUB: UnitPoint = [0.2, 0]

const LANES: UnitPoint[][] = [
  [[0.7, 5.9], [0.6, 3], HUB],
  [HUB, [3, -1.2], [5.5, -2.2]],
  [HUB, [-2.5, -1.8], [-5, -3.1]],
  [[-4.6, -4.4], [-4.2, -3.3], [-3.75, -2.45]],
]

const HOUSE_ROWS: RealHouseRow[] = [
  { start: [-1.6, 2.2], headingDegrees: 90, widths: [1.4, 1.4], depth: 1.5, levels: [2, 1], palette: 'malmenTimber' },
  { start: [2.2, 5.4], headingDegrees: 270, widths: [1.5, 1.5, 1.4], depth: 1.6, levels: [2, 1, 2], palette: 'malmenTimber' },
  { start: [-5.6, 0.3], headingDegrees: 0, widths: [1.5, 1.5], depth: 1.4, levels: [1, 2], palette: 'malmenTimber' },
  { start: [-0.8, -3.9], headingDegrees: 180, widths: [1.5, 1.5], depth: 1.4, levels: [2, 1], palette: 'malmenTimber' },
  { start: [5.2, -3.9], headingDegrees: 180, widths: [1.5, 1.5], depth: 1.3, levels: [1, 2], palette: 'malmenTimber' },
]

const HOSPITAL_ROUTE: UnitPoint[] = [...LANES[3], [-2.5, -1.8], HUB]
const walkRoutes: UnitPoint[][] = [...LANES.slice(0, 3).map((lane) => (lane[0] === HUB ? [...lane].reverse() : lane)), HOSPITAL_ROUTE]

function build(parts: PocketParts) {
  LANES.forEach((points) => addLane(parts.details, points, 0.75, 'cobble'))
  addSquare(parts.details, frameAt(HUB, 1, 1), 'cobble')
  HOUSE_ROWS.forEach((row) => addRealHouseRow(parts, row))
  addGardens(parts)
}

export const malmen: PocketKit = { build, flatRadius: 7, waterBodies: [], places: {}, walkRoutes }
