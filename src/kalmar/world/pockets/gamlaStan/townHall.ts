import { Color } from 'three'
import { addDoor, addWindowRow } from '../../../buildings/facade'
import { buildingFootprints } from '../../../buildings/footprints'
import { pointFromFrame, rectangleRing, subFrame, type OrientedFrame } from '../../../buildings/orientedFrame'
import { hippedRoof, prism, pyramidRoof } from '../../../buildings/primitives'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const WALL = new Color('#efc4b4')
const PLINTH = new Color('#cdb7a0')
const TRIM = new Color('#f7efe0')
const ROOF = new Color('#6e9a86')
const DOOR = new Color('#5b3b2b')
const CLOCK_FACE = new Color('#fbf8ee')
const CLOCK_HAND = new Color('#2f3a44')
const WALL_HEIGHT = 2.4
const TOWER_HEIGHT = 4.4
const LOWER_WINDOWS = { bottomHeight: 0.6, width: 0.3, height: 0.6, spacing: 0.8 }
const UPPER_WINDOWS = { bottomHeight: 1.5, width: 0.3, height: 0.65, spacing: 0.8 }

export function addTownHall(parts: PocketParts) {
  const body = frameAt([-7.3, 2.7], 2, 1.1, 90)
  const bodyRing = rectangleRing(body)
  prism(parts.structure, body, -0.3, 0.35, PLINTH, PLINTH)
  prism(parts.structure, body, 0.35, WALL_HEIGHT, WALL, WALL)
  prism(parts.structure, subFrame(body, [0, 0], [body.halfLength + 0.08, body.halfWidth + 0.08]), WALL_HEIGHT - 0.12, WALL_HEIGHT, TRIM, TRIM)
  hippedRoof(parts.structure, body, WALL_HEIGHT, 0.9, 0.14, ROOF)
  addWindowRow(parts.details, bodyRing[0], bodyRing[1], LOWER_WINDOWS, 2)
  addWindowRow(parts.details, bodyRing[0], bodyRing[1], UPPER_WINDOWS)
  addWindowRow(parts.details, bodyRing[2], bodyRing[3], LOWER_WINDOWS)
  addWindowRow(parts.details, bodyRing[2], bodyRing[3], UPPER_WINDOWS)
  addTownHallTower(parts, body)
  parts.footprints.push(...buildingFootprints(bodyRing))
}

function addTownHallTower(parts: PocketParts, body: OrientedFrame) {
  const tower = subFrame(body, [0, -body.halfWidth + 0.15], [0.75, 0.75])
  const towerRing = rectangleRing(tower)
  prism(parts.structure, tower, -0.3, TOWER_HEIGHT, WALL, WALL)
  prism(parts.structure, subFrame(body, [0, -body.halfWidth + 0.15], [0.83, 0.83]), TOWER_HEIGHT - 0.15, TOWER_HEIGHT, TRIM, TRIM)
  pyramidRoof(parts.structure, towerRing, TOWER_HEIGHT, 1.6, 0.14, ROOF)
  addDoor(parts.details, towerRing[0], towerRing[1], 0.5, 0.7, 1.1, DOOR)
  addWindowRow(parts.details, towerRing[0], towerRing[1], { bottomHeight: 1.6, width: 0.26, height: 0.5, spacing: 0.7 })
  const faceCentre = pointFromFrame(tower, 0, -tower.halfWidth - 0.01)
  prism(parts.details, frameAt(faceCentre, 0.03, 0.34, 0), 3.0, 3.8, CLOCK_FACE, CLOCK_FACE)
  prism(parts.details, frameAt(faceCentre, 0.04, 0.03, 0), 3.4, 3.7, CLOCK_HAND, CLOCK_HAND)
}
