import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { addHouse } from '../../../buildings/houses'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { PLINTH_DARKNESS } from '../../../buildings/palette'
import { levelsToHeight } from '../../../projection'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import { addHouseRow } from '../../houseRows'
import type { PocketParts } from '../../pocketKit'

const FALU_RED = new Color('#8e2f22')
const SHED_ROOF = new Color('#3f4247')

interface Outbuilding {
  centre: UnitPoint
  halfLength: number
  halfWidth: number
  headingDegrees: number
  courtyardSide: UnitPoint
}

const OUTBUILDINGS: Outbuilding[] = [
  { centre: [1.8, -3.4], halfLength: 2.4, halfWidth: 0.7, headingDegrees: 0, courtyardSide: [0, 1] },
  { centre: [6, -1.4], halfLength: 1.8, halfWidth: 0.8, headingDegrees: 90, courtyardSide: [-1, 0] },
]

function addOutbuilding(parts: PocketParts, building: Outbuilding) {
  const outline = rectangleRing(frameAt(building.centre, building.halfLength, building.halfWidth, building.headingDegrees))
  const style = { facade: FALU_RED, plinth: FALU_RED.clone().multiplyScalar(PLINTH_DARKNESS), roof: SHED_ROOF, wallHeight: levelsToHeight(1), seed: 4 }
  addHouse(parts.structure, parts.details, outline, style, { hasChimney: false, hasDoor: true, roofShape: 'gable', streetFacing: building.courtyardSide })
  parts.footprints.push(...buildingFootprints(outline))
}

export function addOutbuildings(parts: PocketParts) {
  OUTBUILDINGS.forEach((building) => addOutbuilding(parts, building))
}

export function addStuccoRows(parts: PocketParts) {
  addHouseRow(parts, { start: [6.2, -5], headingDegrees: 180, widths: [2, 2, 2], depth: 1.3, levels: [2, 2, 3], palette: 'pastel' })
  addHouseRow(parts, { start: [-6.4, -4.8], headingDegrees: 90, widths: [1.8, 1.8], depth: 1.2, levels: [2, 2], palette: 'ochre' })
  addHouseRow(parts, { start: [5.3, 6], headingDegrees: 270, widths: [1.6, 1.6], depth: 1.2, levels: [2, 3], palette: 'pastel' })
}
