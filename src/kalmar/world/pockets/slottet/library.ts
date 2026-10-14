import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { addDoor, addWindowRow, type WindowRow } from '../../../buildings/facade'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addFlowerBed, frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const LIBRARY_CENTRE: UnitPoint = [8.4, 8.4]
const LIBRARY_HEADING_DEGREES = 135
const HALF_LENGTH = 1.25
const HALF_WIDTH = 0.65
const WALL_HEIGHT = 1.5
const WALL_COLOR = new Color('#dcd8cf')
const PLINTH_COLOR = new Color('#a9a498')
const ROOF_COLOR = new Color('#8c8a86')
const GLASS_COLOR = new Color('#9fc4d6')
const WINDOW_ROW: WindowRow = { bottomHeight: 0.4, width: 0.6, height: 0.8, spacing: 0.9 }

export function addLibrary(parts: PocketParts) {
  asEntity('building', () => {
    const frame = frameAt(LIBRARY_CENTRE, HALF_LENGTH, HALF_WIDTH, LIBRARY_HEADING_DEGREES)
    const roofFrame = frameAt(LIBRARY_CENTRE, HALF_LENGTH + 0.06, HALF_WIDTH + 0.06, LIBRARY_HEADING_DEGREES)
    prism(parts.structure, frame, -0.3, 0.2, PLINTH_COLOR, PLINTH_COLOR)
    prism(parts.structure, frame, 0.2, WALL_HEIGHT, WALL_COLOR, WALL_COLOR)
    prism(parts.structure, roofFrame, WALL_HEIGHT, WALL_HEIGHT + 0.12, ROOF_COLOR, ROOF_COLOR)
    const ring = rectangleRing(frame)
    ring.forEach((corner, index) => addWindowRow(parts.details, corner, ring[(index + 1) % ring.length], WINDOW_ROW))
    addDoor(parts.details, ring[2], ring[3], 0.5, 0.7, 1, GLASS_COLOR)
    parts.footprints.push(...buildingFootprints(ring))
    addBench(parts.structure, [8.5, 5.9], 135)
    addFlowerBed(parts, frameAt([6.8, 9.8], 0.7, 0.3, 135), 741)
  })
}
