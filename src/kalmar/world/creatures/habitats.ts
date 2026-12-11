import type { UnitPoint } from '../../sphericalGeometry'
import { frameAt, LAWN_LIFT, PLAZA_LIFT } from '../decor'
import type { PocketId } from '../layout'
import { JUNIPERS } from '../pockets/alvaret/alvar'
import { SHEEP_PASTURES } from '../pockets/alvaret/pastures'
import { POST_MILLS } from '../pockets/alvaret/windmills'
import {
  ACACIA_TRUNK,
  FLAMINGO_WADING_SPOTS,
  MONKEY_ISLAND,
  TIGER_LOG,
  TIGER_PEN,
  TIGER_ROCKS,
  TIGER_START,
  ZEBRA_PEN,
  ZEBRA_START,
  ZEBRA_TROUGH,
  type Boulder,
  type Log,
} from '../pockets/farjestaden/enclosures'
import { circleObstacle, circlePasture, frameObstacle, rectanglePasture, type Obstacle, type Pasture } from './pasture'
import type { Species } from './speciesProfiles'

export interface Habitat {
  pocketId: PocketId
  species: Species
  pasture: Pasture
  obstacles: Obstacle[]
  starts: UnitPoint[]
  groundLift: number
}

const JUNIPER_RADIUS = 0.4
const WINDMILL_RADIUS = 0.8
const FLAMINGO_WADING_RADIUS = 0.35
const DEAD_TREE_RADIUS = 0.11
const ACACIA_TRUNK_RADIUS = 0.1
const DECOR_MARGIN = 0.03

const alvarObstacles: Obstacle[] = [
  ...JUNIPERS.map((juniper) => circleObstacle(juniper.point, JUNIPER_RADIUS * juniper.scale)),
  ...POST_MILLS.map((mill) => circleObstacle(mill.base, WINDMILL_RADIUS)),
]

const sheepHabitats: Habitat[] = SHEEP_PASTURES.map((pasture) => ({
  pocketId: 'alvaret',
  species: 'sheep',
  pasture: rectanglePasture(pasture.centre, pasture.halfEast, pasture.halfNorth),
  obstacles: alvarObstacles,
  starts: pasture.sheepStarts,
  groundLift: LAWN_LIFT,
}))

function boulderObstacle(boulder: Boulder) {
  return circleObstacle(boulder.point, boulder.radius + DECOR_MARGIN)
}

function logObstacle({ start, end, radius }: Log) {
  const centre: UnitPoint = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
  const halfLength = Math.hypot(end[0] - start[0], end[1] - start[1]) / 2 + radius
  const headingDegrees = (Math.atan2(end[1] - start[1], end[0] - start[0]) * 180) / Math.PI
  return frameObstacle(frameAt(centre, halfLength, radius + DECOR_MARGIN, headingDegrees))
}

function flamingoHabitat(spot: UnitPoint): Habitat {
  return {
    pocketId: 'farjestaden',
    species: 'flamingo',
    pasture: circlePasture(spot, FLAMINGO_WADING_RADIUS),
    obstacles: [],
    starts: [spot],
    groundLift: PLAZA_LIFT,
  }
}

const djurparkHabitats: Habitat[] = [
  {
    pocketId: 'farjestaden',
    species: 'tiger',
    pasture: rectanglePasture(TIGER_PEN.centre, TIGER_PEN.halfEast, TIGER_PEN.halfNorth),
    obstacles: [...TIGER_ROCKS.map(boulderObstacle), logObstacle(TIGER_LOG)],
    starts: [TIGER_START],
    groundLift: LAWN_LIFT,
  },
  {
    pocketId: 'farjestaden',
    species: 'zebra',
    pasture: rectanglePasture(ZEBRA_PEN.centre, ZEBRA_PEN.halfEast, ZEBRA_PEN.halfNorth),
    obstacles: [
      circleObstacle(ACACIA_TRUNK, ACACIA_TRUNK_RADIUS),
      frameObstacle(frameAt(ZEBRA_TROUGH.centre, ZEBRA_TROUGH.halfLength + DECOR_MARGIN, ZEBRA_TROUGH.halfWidth + DECOR_MARGIN)),
    ],
    starts: [ZEBRA_START],
    groundLift: LAWN_LIFT,
  },
  {
    pocketId: 'farjestaden',
    species: 'macaque',
    pasture: circlePasture(MONKEY_ISLAND.centre, MONKEY_ISLAND.topRadius),
    obstacles: [circleObstacle(MONKEY_ISLAND.deadTree, DEAD_TREE_RADIUS)],
    starts: MONKEY_ISLAND.starts,
    groundLift: MONKEY_ISLAND.topHeight,
  },
  ...FLAMINGO_WADING_SPOTS.map(flamingoHabitat),
]

export const habitats: Habitat[] = [...sheepHabitats, ...djurparkHabitats]
