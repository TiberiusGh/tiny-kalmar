import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { addHouse } from '../../../buildings/houses'
import { PLINTH_DARKNESS } from '../../../buildings/palette'
import { lathe } from '../../../buildings/primitives'
import { levelsToHeight } from '../../../projection'
import { addFlowerBed, frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const VILLA_CENTRE = [3.4, -2.6] as const
const TOWER_CENTRE = [4.5, -2.6] as const
const WALL_COLOR = new Color('#f2f2ee')
const ROOF_COLOR = new Color('#7d8085')
const TOWER_SEGMENTS = 8

function addVilla(parts: PocketParts) {
  const style = { facade: WALL_COLOR, plinth: WALL_COLOR.clone().multiplyScalar(PLINTH_DARKNESS), roof: ROOF_COLOR, wallHeight: levelsToHeight(3), seed: 31 }
  const outline = rectangleRing(frameAt([VILLA_CENTRE[0], VILLA_CENTRE[1]], 0.8, 0.55, 0))
  addHouse(parts.structure, parts.details, outline, style, { hasChimney: true, hasDoor: true, roofShape: 'gable', streetFacing: [0, -1] })
  parts.footprints.push(...buildingFootprints(outline))
}

function addTower(parts: PocketParts) {
  const wallProfile = [
    { radius: 0.42, height: -0.2 },
    { radius: 0.42, height: 2.1 },
  ]
  const roofProfile = [
    { radius: 0.52, height: 2.1 },
    { radius: 0.4, height: 2.2 },
    { radius: 0, height: 2.8 },
  ]
  lathe(parts.structure, [TOWER_CENTRE[0], TOWER_CENTRE[1]], wallProfile, TOWER_SEGMENTS, WALL_COLOR)
  lathe(parts.structure, [TOWER_CENTRE[0], TOWER_CENTRE[1]], roofProfile, TOWER_SEGMENTS, ROOF_COLOR)
}

function addRoseGarden(parts: PocketParts) {
  addFlowerBed(parts, frameAt([3.4, -4.1], 0.8, 0.35), 3101)
  addFlowerBed(parts, frameAt([2.5, -4.9], 0.4, 0.35), 3102)
}

export function addSolliden(parts: PocketParts) {
  asEntity('building', () => {
    addVilla(parts)
    addTower(parts)
    addRoseGarden(parts)
  })
}
