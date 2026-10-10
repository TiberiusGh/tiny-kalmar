import { Color } from 'three'
import { addDoor, addWindowRow, type WindowRow } from '../../../buildings/facade'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addDiscPad, addFlowerBed, addLampPost, addPad, frameAt, PLAZA_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const MUSEUM_CENTRE: UnitPoint = [11.1, -5.6]
const MUSEUM_HALF_SIZE = 1.1
const WALL_HEIGHT = 2.4
const TIMBER_COLOR = new Color('#26292d')
const ROOF_COLOR = new Color('#3b4046')
const PLINTH_COLOR = new Color('#55595f')
const PLAZA_COLOR = new Color('#e3d9c3')
const DOOR_COLOR = new Color('#9fc4d6')
const SCULPTURE_COLOR = new Color('#e8643c')
const SCULPTURE_BASE_COLOR = new Color('#ece6d6')
const BIG_WINDOWS: WindowRow = { bottomHeight: 0.55, width: 0.75, height: 1.3, spacing: 1.2 }

function addBuilding(parts: PocketParts) {
  const frame = frameAt(MUSEUM_CENTRE, MUSEUM_HALF_SIZE, MUSEUM_HALF_SIZE)
  prism(parts.structure, frame, -0.3, 0.25, PLINTH_COLOR, PLINTH_COLOR)
  prism(parts.structure, frame, 0.25, WALL_HEIGHT, TIMBER_COLOR, TIMBER_COLOR)
  prism(parts.structure, frameAt(MUSEUM_CENTRE, MUSEUM_HALF_SIZE + 0.1, MUSEUM_HALF_SIZE + 0.1), WALL_HEIGHT, WALL_HEIGHT + 0.12, ROOF_COLOR, ROOF_COLOR)
  const ring = rectangleRing(frame)
  addWindowRow(parts.details, ring[0], ring[1], BIG_WINDOWS)
  addWindowRow(parts.details, ring[1], ring[2], BIG_WINDOWS)
  addWindowRow(parts.details, ring[2], ring[3], BIG_WINDOWS)
  addDoor(parts.details, ring[3], ring[0], 0.5, 0.8, 1.2, DOOR_COLOR)
  parts.footprints.push(...buildingFootprints(ring))
}

function addForecourt(parts: PocketParts) {
  addPad(parts.details, frameAt([MUSEUM_CENTRE[0] - 2.2, MUSEUM_CENTRE[1]], 1.3, 2), PLAZA_LIFT, PLAZA_COLOR)
  const sculptureCentre: UnitPoint = [MUSEUM_CENTRE[0] - 2.2, MUSEUM_CENTRE[1] + 0.6]
  lathe(parts.structure, sculptureCentre, [{ radius: 0.3, height: 0 }, { radius: 0.3, height: 0.35 }], 6, SCULPTURE_BASE_COLOR)
  lathe(parts.structure, sculptureCentre, [{ radius: 0.2, height: 0.35 }, { radius: 0.34, height: 0.8 }, { radius: 0.12, height: 1.2 }, { radius: 0, height: 1.35 }], 7, SCULPTURE_COLOR)
  addBench(parts.structure, [MUSEUM_CENTRE[0] - 2.2, MUSEUM_CENTRE[1] - 1.1], 0)
  addLampPost(parts.structure, [MUSEUM_CENTRE[0] - 1.5, MUSEUM_CENTRE[1] - 1.8])
  addLampPost(parts.structure, [MUSEUM_CENTRE[0] - 1.5, MUSEUM_CENTRE[1] + 1.8])
  addFlowerBed(parts, frameAt([MUSEUM_CENTRE[0] - 0.4, MUSEUM_CENTRE[1] - 2.0], 0.8, 0.3), 731)
  addDiscPad(parts.details, [MUSEUM_CENTRE[0] - 2.2, MUSEUM_CENTRE[1] + 0.6], 0.7, PLAZA_LIFT + 0.004, PLAZA_COLOR)
}

export function addArtMuseum(parts: PocketParts) {
  addBuilding(parts)
  addForecourt(parts)
}
