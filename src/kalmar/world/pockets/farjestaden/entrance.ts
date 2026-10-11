import { Color } from 'three'
import { hippedRoof, lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const BUILDING_CENTRE: UnitPoint = [-3.5, -1.2]
const CLOWN_POSITION: UnitPoint = [-1.7, 1.55]
const GIRAFFE_POSITION: UnitPoint = [-1.9, -0.95]
const CYPRESS_POSITIONS: UnitPoint[] = [[-4.7, -1.9], [-2.4, -1.9]]
const WALL_HEIGHT = 0.8

const COLORS = {
  wall: new Color('#e3c46e'),
  roof: new Color('#3a332d'),
  jacket: new Color('#c8302f'),
  face: new Color('#f0d5c0'),
  hat: new Color('#1f1f1f'),
  giraffe: new Color('#e0b24a'),
  giraffeSpot: new Color('#8a5a2b'),
  cypress: new Color('#2f5a34'),
  pot: new Color('#b5654a'),
}

function addEntranceBuilding(parts: PocketParts) {
  const frame = frameAt(BUILDING_CENTRE, 0.9, 0.5)
  prism(parts.structure, frame, -0.1, WALL_HEIGHT, COLORS.wall, COLORS.wall)
  hippedRoof(parts.structure, frame, WALL_HEIGHT, 0.4, 0.12, COLORS.roof)
}

function addInflatableClown(parts: PocketParts) {
  lathe(parts.structure, CLOWN_POSITION, [{ radius: 0.34, height: 0 }, { radius: 0.42, height: 0.45 }, { radius: 0.3, height: 0.9 }, { radius: 0.2, height: 1.0 }, { radius: 0, height: 1.0 }], 8, COLORS.jacket)
  lathe(parts.structure, CLOWN_POSITION, [{ radius: 0.2, height: 1.0 }, { radius: 0.22, height: 1.2 }, { radius: 0.14, height: 1.4 }, { radius: 0, height: 1.42 }], 8, COLORS.face)
  lathe(parts.structure, CLOWN_POSITION, [{ radius: 0.28, height: 1.4 }, { radius: 0.15, height: 1.42 }, { radius: 0.15, height: 1.75 }, { radius: 0, height: 1.77 }], 8, COLORS.hat)
}

function addGiraffeStatue(parts: PocketParts) {
  const [east, north] = GIRAFFE_POSITION
  prism(parts.structure, frameAt([east, north], 0.4, 0.17), 0.55, 1.05, COLORS.giraffe, COLORS.giraffeSpot)
  prism(parts.structure, frameAt([east + 0.3, north], 0.1, 0.1), 1.05, 2.0, COLORS.giraffe, COLORS.giraffe)
  prism(parts.structure, frameAt([east + 0.42, north], 0.16, 0.09), 1.85, 2.1, COLORS.giraffe, COLORS.giraffeSpot)
  for (const legEast of [-0.3, 0.3]) {
    for (const legNorth of [-0.1, 0.1]) prism(parts.structure, frameAt([east + legEast, north + legNorth], 0.05, 0.05), 0, 0.55, COLORS.giraffe, COLORS.giraffe)
  }
}

function addPottedCypresses(parts: PocketParts) {
  for (const position of CYPRESS_POSITIONS) {
    lathe(parts.structure, position, [{ radius: 0.2, height: 0 }, { radius: 0.24, height: 0.3 }, { radius: 0.2, height: 0.32 }], 7, COLORS.pot)
    lathe(parts.structure, position, [{ radius: 0.2, height: 0.3 }, { radius: 0.22, height: 0.6 }, { radius: 0.12, height: 1.2 }, { radius: 0, height: 1.5 }], 7, COLORS.cypress)
  }
}

export function addEntrance(parts: PocketParts) {
  addEntranceBuilding(parts)
  addInflatableClown(parts)
  addGiraffeStatue(parts)
  addPottedCypresses(parts)
}
