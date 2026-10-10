import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { addHouse } from '../../../buildings/houses'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { lathe, prism } from '../../../buildings/primitives'
import type { BuildingStyle } from '../../../buildings/palette'
import { levelsToHeight } from '../../../projection'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addPad, frameAt, PLAZA_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const HALF_DEPTH = 1.3
const HALF_FRONT = 2.1
const COLUMN_COUNT = 5
const COLUMN_HEIGHT = 1.35
const COLORS = {
  facade: new Color('#f0e4c4'),
  roof: new Color('#7a8a86'),
  column: new Color('#fbf5e6'),
  portico: new Color('#d8c9a2'),
  pediment: new Color('#c9bb94'),
  steps: new Color('#cfc7b4'),
}

function theatreStyle(): BuildingStyle {
  return { facade: COLORS.facade, plinth: COLORS.portico, roof: COLORS.roof, wallHeight: levelsToHeight(3), seed: 77 }
}

function addTheatreBody(parts: PocketParts, centre: UnitPoint) {
  const outline = rectangleRing(frameAt(centre, HALF_FRONT, HALF_DEPTH, 90))
  addHouse(parts.structure, parts.details, outline, theatreStyle(), { hasChimney: false, hasDoor: false, roofShape: 'flat', streetFacing: [-1, 0] })
  parts.footprints.push(...buildingFootprints(outline))
}

function addColumns(parts: PocketParts, porticoCentre: UnitPoint) {
  const span = HALF_FRONT - 0.3
  for (let index = 0; index < COLUMN_COUNT; index++) {
    const north = porticoCentre[1] - span + (index / (COLUMN_COUNT - 1)) * span * 2
    const profile = [{ radius: 0.13, height: 0.05 }, { radius: 0.1, height: 0.15 }, { radius: 0.1, height: COLUMN_HEIGHT }, { radius: 0.14, height: COLUMN_HEIGHT + 0.08 }]
    lathe(parts.structure, [porticoCentre[0] - 0.3, north], profile, 6, COLORS.column)
  }
}

function addPortico(parts: PocketParts, centre: UnitPoint) {
  const porticoCentre: UnitPoint = [centre[0] - HALF_DEPTH - 0.5, centre[1]]
  const roofCentre: UnitPoint = [porticoCentre[0] + 0.1, porticoCentre[1]]
  prism(parts.structure, frameAt(porticoCentre, HALF_FRONT - 0.1, 0.7, 90), 0, 0.12, COLORS.steps, COLORS.steps)
  prism(parts.structure, frameAt([porticoCentre[0] - 0.7, porticoCentre[1]], 1.1, 0.25, 90), 0, 0.12, COLORS.steps, COLORS.steps)
  addColumns(parts, porticoCentre)
  prism(parts.structure, frameAt(roofCentre, HALF_FRONT - 0.1, 0.62, 90), COLUMN_HEIGHT + 0.12, COLUMN_HEIGHT + 0.42, COLORS.portico, COLORS.portico)
  prism(parts.structure, frameAt(roofCentre, 1.2, 0.5, 90), COLUMN_HEIGHT + 0.42, COLUMN_HEIGHT + 0.7, COLORS.pediment, COLORS.pediment)
  prism(parts.structure, frameAt(roofCentre, 0.5, 0.4, 90), COLUMN_HEIGHT + 0.7, COLUMN_HEIGHT + 0.95, COLORS.pediment, COLORS.pediment)
}

export function addKalmarTheatre(parts: PocketParts, centre: UnitPoint) {
  addPad(parts.details, frameAt([centre[0] - HALF_DEPTH - 0.8, centre[1]], HALF_FRONT + 0.2, 1.1, 90), PLAZA_LIFT, COLORS.steps)
  addTheatreBody(parts, centre)
  addPortico(parts, centre)
}
