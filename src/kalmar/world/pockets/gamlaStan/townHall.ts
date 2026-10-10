import { Color } from 'three'
import { addDoor, addWindowRow } from '../../../buildings/facade'
import { buildingFootprints } from '../../../buildings/footprints'
import { pointFromFrame, rectangleRing, subFrame, type OrientedFrame } from '../../../buildings/orientedFrame'
import { hippedRoof, prism } from '../../../buildings/primitives'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const WALL = new Color('#e3d3a0')
const PLINTH = new Color('#b7a999')
const TRIM = new Color('#6b4a36')
const ROOF = new Color('#8a4e38')
const CHIMNEY = new Color('#a45742')
const DOOR = new Color('#4a3426')
const WALL_HEIGHT = 2.4
const ROOF_RISE = 0.9
const CHIMNEY_ALONG_OFFSETS = [-0.7, 0.7]
const LOWER_WINDOWS = { bottomHeight: 0.6, width: 0.3, height: 0.6, spacing: 0.8 }
const UPPER_WINDOWS = { bottomHeight: 1.5, width: 0.3, height: 0.65, spacing: 0.8 }

function addChimneys(parts: PocketParts, body: OrientedFrame) {
  CHIMNEY_ALONG_OFFSETS.forEach((along) => {
    const centre = pointFromFrame(body, along, 0)
    prism(parts.structure, frameAt(centre, 0.15, 0.15, 270), WALL_HEIGHT + ROOF_RISE - 0.15, WALL_HEIGHT + ROOF_RISE + 0.5, CHIMNEY, CHIMNEY)
  })
}

export function addTownHall(parts: PocketParts) {
  const body = frameAt([6.9, 2.9], 2, 1.1, 270)
  const bodyRing = rectangleRing(body)
  prism(parts.structure, body, -0.3, 0.35, PLINTH, PLINTH)
  prism(parts.structure, body, 0.35, WALL_HEIGHT, WALL, WALL)
  prism(parts.structure, subFrame(body, [0, 0], [body.halfLength + 0.08, body.halfWidth + 0.08]), WALL_HEIGHT - 0.12, WALL_HEIGHT, TRIM, TRIM)
  hippedRoof(parts.structure, body, WALL_HEIGHT, ROOF_RISE, 0.14, ROOF)
  addChimneys(parts, body)
  bodyRing.forEach((start, index) => {
    const end = bodyRing[(index + 1) % bodyRing.length]
    addWindowRow(parts.details, start, end, LOWER_WINDOWS, index === 0 ? 2 : undefined)
    addWindowRow(parts.details, start, end, UPPER_WINDOWS)
  })
  addDoor(parts.details, bodyRing[0], bodyRing[1], 0.5, 0.7, 1.1, DOOR)
  parts.footprints.push(...buildingFootprints(bodyRing))
}
