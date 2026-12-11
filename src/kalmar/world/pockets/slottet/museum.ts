import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { addDoor, addWindowRow, type WindowRow } from '../../../buildings/facade'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addDiscPad, addFlowerBed, addLampPost, frameAt, PLAZA_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const MUSEUM_CENTRE: UnitPoint = [11.2, -4]
const MUSEUM_HALF_SIZE = 1
const WALL_HEIGHT = 3
const UPPER_HEIGHT = 3.9
const UPPER_HALF_SIZE = 0.65
const WALL_COLOR = new Color('#3b3f47')
const ROOF_COLOR = new Color('#2e3239')
const PLINTH_COLOR = new Color('#4a4e57')
const PLAZA_COLOR = new Color('#e3d9c3')
const DOOR_COLOR = new Color('#9fc4d6')
const SCULPTURE_COLOR = new Color('#e8643c')
const SCULPTURE_CENTRE: UnitPoint = [11.7, -2.35]
const SCULPTURE_PAD_RADIUS = 0.8
const SCULPTURE_BASE_COLOR = new Color('#ece6d6')
const SMALL_WINDOWS: WindowRow = { bottomHeight: 1.3, width: 0.25, height: 0.25, spacing: 0.7 }
const PAVILION_CENTRE: UnitPoint = [10.6, -5.7]
const PAVILION_WALL_COLOR = new Color('#f1efe8')
const PAVILION_ROOF_COLOR = new Color('#d9d6cc')

function addBuilding(parts: PocketParts) {
  asEntity('building', () => {
    const frame = frameAt(MUSEUM_CENTRE, MUSEUM_HALF_SIZE, MUSEUM_HALF_SIZE)
    prism(parts.structure, frame, -0.3, 0.25, PLINTH_COLOR, PLINTH_COLOR)
    prism(parts.structure, frame, 0.25, WALL_HEIGHT, WALL_COLOR, WALL_COLOR)
    prism(parts.structure, frameAt(MUSEUM_CENTRE, MUSEUM_HALF_SIZE + 0.1, MUSEUM_HALF_SIZE + 0.1), WALL_HEIGHT, WALL_HEIGHT + 0.12, ROOF_COLOR, ROOF_COLOR)
    prism(parts.structure, frameAt(MUSEUM_CENTRE, UPPER_HALF_SIZE, UPPER_HALF_SIZE), WALL_HEIGHT + 0.12, UPPER_HEIGHT, WALL_COLOR, ROOF_COLOR)
    const ring = rectangleRing(frame)
    addWindowRow(parts.details, ring[0], ring[1], SMALL_WINDOWS)
    addWindowRow(parts.details, ring[1], ring[2], SMALL_WINDOWS)
    addWindowRow(parts.details, ring[2], ring[3], SMALL_WINDOWS)
    addDoor(parts.details, ring[3], ring[0], 0.5, 0.8, 1.2, DOOR_COLOR)
    parts.footprints.push(...buildingFootprints(ring))
  })
}

function addPavilion(parts: PocketParts) {
  const frame = frameAt(PAVILION_CENTRE, 0.9, 0.55)
  asEntity('building', () => prism(parts.structure, frame, -0.1, 0.9, PAVILION_WALL_COLOR, PAVILION_ROOF_COLOR))
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
}

function addForecourt(parts: PocketParts) {
  const sculptureCentre = SCULPTURE_CENTRE
  addDiscPad(parts.details, sculptureCentre, SCULPTURE_PAD_RADIUS, PLAZA_LIFT, PLAZA_COLOR)
  asEntity('sculpture', () => {
    lathe(
      parts.structure,
      sculptureCentre,
      [
        { radius: 0.3, height: 0 },
        { radius: 0.3, height: 0.35 },
      ],
      6,
      SCULPTURE_BASE_COLOR,
    )
    lathe(
      parts.structure,
      sculptureCentre,
      [
        { radius: 0.2, height: 0.35 },
        { radius: 0.34, height: 0.8 },
        { radius: 0.12, height: 1.2 },
        { radius: 0, height: 1.35 },
      ],
      7,
      SCULPTURE_COLOR,
    )
  })
  addBench(parts.structure, [10.6, -2.1], 0)
  addLampPost(parts.structure, [8.1, -5.1])
  addLampPost(parts.structure, [10.5, -2.5])
  addFlowerBed(parts, frameAt([10.2, -6.6], 0.7, 0.3), 731)
}

export function addArtMuseum(parts: PocketParts) {
  addBuilding(parts)
  addPavilion(parts)
  addForecourt(parts)
}
