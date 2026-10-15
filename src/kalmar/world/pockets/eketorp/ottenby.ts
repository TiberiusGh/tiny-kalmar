import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { addHouse } from '../../../buildings/houses'
import { PLINTH_DARKNESS } from '../../../buildings/palette'
import { addRock, boulderRings, LIMESTONE } from '../../../ground/rocks'
import { levelsToHeight } from '../../../projection'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const SHORE_ROCKS: { point: UnitPoint; radius: number; height: number }[] = [
  { point: [-1.4, -4.5], radius: 0.5, height: 0.35 },
  { point: [3.2, -3.5], radius: 0.45, height: 0.4 },
  { point: [-0.55, -4.75], radius: 0.18, height: 0.14 },
  { point: [-2.2, -4.0], radius: 0.14, height: 0.1 },
  { point: [3.95, -3.0], radius: 0.16, height: 0.13 },
]
const ROCK_SEGMENTS = 7
const ROCK_SEED = 9300
const OBSERVATORY_WALL = new Color('#f4efe0')
const OBSERVATORY_CENTRE: UnitPoint = [-3.55, -0.63]
const OBSERVATORY_HEADING_DEGREES = 280
const OBSERVATORY_ROOF = new Color('#b3262b')

function addObservatory(parts: PocketParts) {
  const style = { facade: OBSERVATORY_WALL, plinth: OBSERVATORY_WALL.clone().multiplyScalar(PLINTH_DARKNESS), roof: OBSERVATORY_ROOF, wallHeight: levelsToHeight(1), seed: 91 }
  const outline = rectangleRing(frameAt(OBSERVATORY_CENTRE, 0.9, 0.5, OBSERVATORY_HEADING_DEGREES))
  addHouse(parts.structure, parts.details, outline, style, { hasChimney: true, hasDoor: true, roofShape: 'gable', streetFacing: [0.17, -0.98] })
  parts.footprints.push(...buildingFootprints(outline))
}

function addShoreRock(parts: PocketParts, point: UnitPoint, radius: number, height: number, seed: number) {
  addRock(parts.structure, point, boulderRings(radius, height), ROCK_SEGMENTS, seed, LIMESTONE)
}

export function addOttenby(parts: PocketParts) {
  addObservatory(parts)
  SHORE_ROCKS.forEach((rock, index) => addShoreRock(parts, rock.point, rock.radius, rock.height, ROCK_SEED + index))
}
