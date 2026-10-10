import { Color } from 'three'
import { addDoor, addWindowRow } from '../../../buildings/facade'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing, subFrame } from '../../../buildings/orientedFrame'
import { hippedRoof, lathe, prism } from '../../../buildings/primitives'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const WALL = new Color('#ede0b4')
const PLINTH = new Color('#c4c4bc')
const TRIM = new Color('#f1ece0')
const ROOF = new Color('#9e4a36')
const COPPER = new Color('#6fa08c')
const DOOR = new Color('#5b3b2b')
const WALL_HEIGHT = 2.4
const ROOF_RISE = 0.9
const CUPOLA_BASE = WALL_HEIGHT + ROOF_RISE - 0.2
const CUPOLA_DRUM = [{ radius: 0.4, height: CUPOLA_BASE }, { radius: 0.4, height: CUPOLA_BASE + 0.7 }]
const CUPOLA_DOME = [
  { radius: 0.5, height: CUPOLA_BASE + 0.7 },
  { radius: 0.46, height: CUPOLA_BASE + 0.8 },
  { radius: 0.26, height: CUPOLA_BASE + 1.2 },
  { radius: 0.05, height: CUPOLA_BASE + 1.6 },
  { radius: 0, height: CUPOLA_BASE + 1.9 },
]
const LOWER_WINDOWS = { bottomHeight: 0.6, width: 0.3, height: 0.6, spacing: 0.8 }
const UPPER_WINDOWS = { bottomHeight: 1.5, width: 0.3, height: 0.65, spacing: 0.8 }

export function addTownHall(parts: PocketParts) {
  const body = frameAt([6.9, 2.9], 2, 1.1, 270)
  const bodyRing = rectangleRing(body)
  prism(parts.structure, body, -0.3, 0.35, PLINTH, PLINTH)
  prism(parts.structure, body, 0.35, WALL_HEIGHT, WALL, WALL)
  prism(parts.structure, subFrame(body, [0, 0], [body.halfLength + 0.08, body.halfWidth + 0.08]), WALL_HEIGHT - 0.12, WALL_HEIGHT, TRIM, TRIM)
  hippedRoof(parts.structure, body, WALL_HEIGHT, ROOF_RISE, 0.14, ROOF)
  lathe(parts.structure, body.centre, CUPOLA_DRUM, 8, WALL)
  lathe(parts.structure, body.centre, CUPOLA_DOME, 8, COPPER)
  bodyRing.forEach((start, index) => {
    const end = bodyRing[(index + 1) % bodyRing.length]
    addWindowRow(parts.details, start, end, LOWER_WINDOWS, index === 0 ? 2 : undefined)
    addWindowRow(parts.details, start, end, UPPER_WINDOWS)
  })
  addDoor(parts.details, bodyRing[0], bodyRing[1], 0.5, 0.7, 1.1, DOOR)
  parts.footprints.push(...buildingFootprints(bodyRing))
}
