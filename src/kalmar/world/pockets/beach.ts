import { Color } from 'three'
import { prism } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { addPad, frameAt, SAND_LIFT } from '../decor'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addSeaside } from './beach/seaside'

const LOW_HALL_HEIGHT = 1.4
const TALL_HALL_HEIGHT = 2.3
const ROOF_BAND_HEIGHT = 0.14
const GLASS_BOTTOM = 0.35
const GLASS_TOP = 1.15
const EAST_WALL = -2.1
const LOW_HALL_NORTH_RANGE: UnitPoint = [-3.3, 1.2]
const TALL_HALL_NORTH_RANGE: UnitPoint = [1.2, 3.9]
const HALL_HALF_DEPTH = 1.5
const HALL_CENTRE_EAST = EAST_WALL - HALL_HALF_DEPTH

const COLORS = {
  sand: new Color('#f3e3b0'),
  wall: new Color('#e2e4e6'),
  teal: new Color('#2e8fa3'),
  glass: new Color('#9bd6e2'),
  post: new Color('#cfd3d8'),
}

function hallFrame(northRange: UnitPoint) {
  const centreNorth = (northRange[0] + northRange[1]) / 2
  return frameAt([HALL_CENTRE_EAST, centreNorth], HALL_HALF_DEPTH, (northRange[1] - northRange[0]) / 2)
}

function addHallBlock(parts: PocketParts, northRange: UnitPoint, height: number) {
  prism(parts.structure, hallFrame(northRange), -0.2, height, COLORS.wall, COLORS.wall)
  prism(parts.structure, hallFrame(northRange), height, height + ROOF_BAND_HEIGHT, COLORS.teal, COLORS.teal)
  const centreNorth = (northRange[0] + northRange[1]) / 2
  const glassHalfLength = (northRange[1] - northRange[0]) / 2 - 0.25
  prism(parts.details, frameAt([EAST_WALL + 0.02, centreNorth], 0.02, glassHalfLength), GLASS_BOTTOM, GLASS_TOP + (height - LOW_HALL_HEIGHT), COLORS.glass, COLORS.glass)
}

function addEntranceCanopy(parts: PocketParts) {
  for (const north of [-0.4, 1]) prism(parts.structure, frameAt([-1.3, north], 0.06, 0.06), 0, 1.1, COLORS.post, COLORS.post)
  prism(parts.structure, frameAt([-1.6, 0.3], 0.5, 0.9), 1.1, 1.22, COLORS.teal, COLORS.teal)
}

function build(parts: PocketParts) {
  addPad(parts.details, frameAt([0.9, 0], 1.4, 4.8), SAND_LIFT, COLORS.sand)
  addHallBlock(parts, LOW_HALL_NORTH_RANGE, LOW_HALL_HEIGHT)
  addHallBlock(parts, TALL_HALL_NORTH_RANGE, TALL_HALL_HEIGHT)
  addEntranceCanopy(parts)
  addSeaside(parts)
}

export const beach: PocketKit = {
  build,
  flatRadius: 7,
  places: {},
  waterBodies: [],
  walkRoutes: [
    [[-0.1, -5.9], [-0.3, -3], [-0.5, 0], [0, 0]],
    [[-0.7, 5.9], [-0.6, 3], [-0.5, 0], [0, 0]],
    [[-0.1, -5.9], [-0.3, -3], [-0.5, 0], [-0.6, 3], [-0.7, 5.9]],
  ],
}
