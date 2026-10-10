import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { addHouse } from '../../../buildings/houses'
import { PLINTH_DARKNESS } from '../../../buildings/palette'
import { lathe } from '../../../buildings/primitives'
import { levelsToHeight } from '../../../projection'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const SHORE_ROCKS: { point: UnitPoint; radius: number; height: number }[] = [
  { point: [-1.5, -4.4], radius: 0.6, height: 0.45 },
  { point: [1.6, -4.5], radius: 0.5, height: 0.35 },
  { point: [3.2, -3.5], radius: 0.45, height: 0.4 },
  { point: [-3.4, -3.2], radius: 0.55, height: 0.4 },
]
const ROCK_COLOR = new Color('#8e8f93')
const OBSERVATORY_WALL = new Color('#f4efe0')
const OBSERVATORY_ROOF = new Color('#b3262b')

function addObservatory(parts: PocketParts) {
  const style = { facade: OBSERVATORY_WALL, plinth: OBSERVATORY_WALL.clone().multiplyScalar(PLINTH_DARKNESS), roof: OBSERVATORY_ROOF, wallHeight: levelsToHeight(1), seed: 91 }
  const outline = rectangleRing(frameAt([-2.9, -1.2], 0.9, 0.5, 0))
  addHouse(parts.structure, parts.details, outline, style, { hasChimney: true, hasDoor: true, roofShape: 'gable', streetFacing: [0, -1] })
  parts.footprints.push(...buildingFootprints(outline))
}

function addShoreRock(parts: PocketParts, point: UnitPoint, radius: number, height: number) {
  const profile = [{ radius, height: -0.05 }, { radius: radius * 0.9, height: height * 0.55 }, { radius: radius * 0.5, height }, { radius: 0, height: height * 1.08 }]
  lathe(parts.structure, point, profile, 7, ROCK_COLOR, point[0])
}

export function addOttenby(parts: PocketParts) {
  addObservatory(parts)
  for (const rock of SHORE_ROCKS) addShoreRock(parts, rock.point, rock.radius, rock.height)
}
