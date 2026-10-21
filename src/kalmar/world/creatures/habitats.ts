import type { UnitPoint } from '../../sphericalGeometry'
import { LAWN_LIFT, PLAZA_LIFT } from '../decor'
import type { PocketId } from '../layout'
import { JUNIPERS } from '../pockets/alvaret/alvar'
import { SHEEP_PASTURES } from '../pockets/alvaret/pastures'
import { POST_MILLS } from '../pockets/alvaret/windmills'
import { FLAMINGO_POND, FLAMINGO_STARTS, MONKEY_ISLAND, TIGER_PEN, TIGER_START, ZEBRA_PEN, ZEBRA_START } from '../pockets/farjestaden/enclosures'
import { circleObstacle, circlePasture, rectanglePasture, type Obstacle, type Pasture } from './pasture'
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
const MONKEY_ISLAND_TOP = 0.3
const MONKEY_ROAMING_RADIUS = 0.42
const FLAMINGO_SHORE_CLEARANCE = 0.08
const DEAD_TREE_RADIUS = 0.12
const MACAQUE_COUNT = 2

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

const djurparkHabitats: Habitat[] = [
  { pocketId: 'farjestaden', species: 'tiger', pasture: rectanglePasture(TIGER_PEN.centre, TIGER_PEN.halfEast, TIGER_PEN.halfNorth), obstacles: [], starts: [TIGER_START], groundLift: LAWN_LIFT },
  { pocketId: 'farjestaden', species: 'zebra', pasture: rectanglePasture(ZEBRA_PEN.centre, ZEBRA_PEN.halfEast, ZEBRA_PEN.halfNorth), obstacles: [], starts: [ZEBRA_START], groundLift: LAWN_LIFT },
  {
    pocketId: 'farjestaden',
    species: 'macaque',
    pasture: circlePasture(MONKEY_ISLAND.centre, MONKEY_ROAMING_RADIUS),
    obstacles: [circleObstacle([MONKEY_ISLAND.centre[0] - 0.15, MONKEY_ISLAND.centre[1] + 0.08], DEAD_TREE_RADIUS)],
    starts: MONKEY_ISLAND.starts.slice(1, 1 + MACAQUE_COUNT),
    groundLift: MONKEY_ISLAND_TOP,
  },
  { pocketId: 'farjestaden', species: 'flamingo', pasture: circlePasture(FLAMINGO_POND.centre, FLAMINGO_POND.radius - FLAMINGO_SHORE_CLEARANCE), obstacles: [], starts: FLAMINGO_STARTS, groundLift: PLAZA_LIFT },
]

export const habitats: Habitat[] = [...sheepHabitats, ...djurparkHabitats]
