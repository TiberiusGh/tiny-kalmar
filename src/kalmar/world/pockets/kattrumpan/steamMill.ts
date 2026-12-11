import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { addDoor, addWindowRow } from '../../../buildings/facade'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { hippedRoof, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const CENTRE: UnitPoint = [4.6, 7.2]
const WALL_HEIGHT = 3.4
const TOWER_HEIGHT = 5.2
const BRICK = new Color('#a8604c')
const SANDSTONE = new Color('#c9b896')
const ROOF = new Color('#4e4b4a')
const DOOR = new Color('#3b2c26')
const CANNON = new Color('#2f3338')
const STOREY_WINDOWS = [0.4, 1.4, 2.4].map((bottomHeight) => ({ bottomHeight, width: 0.28, height: 0.6, spacing: 0.7 }))

function addMillBody(parts: PocketParts) {
  const frame = frameAt(CENTRE, 2.2, 1.3)
  const ring = rectangleRing(frame) as [number, number][]
  prism(parts.structure, frame, -0.2, WALL_HEIGHT, BRICK, BRICK)
  hippedRoof(parts.structure, frame, WALL_HEIGHT, 0.7, 0.15, ROOF)
  prism(parts.details, frameAt(CENTRE, 2.23, 1.33), WALL_HEIGHT - 0.12, WALL_HEIGHT, SANDSTONE, SANDSTONE)
  for (const bandHeight of [1.0, 2.0]) prism(parts.details, frameAt(CENTRE, 2.22, 1.32), bandHeight, bandHeight + 0.07, SANDSTONE, SANDSTONE)
  const [southWest, southEast, northEast, northWest] = ring
  for (const [start, end] of [
    [southWest, southEast],
    [northEast, northWest],
  ]) {
    for (const windows of STOREY_WINDOWS) addWindowRow(parts.details, start, end, windows)
  }
  addDoor(parts.details, southWest, southEast, 0.5, 0.6, 1, DOOR)
  parts.footprints.push(...buildingFootprints(ring))
}

function addMerlon(parts: PocketParts, east: number, north: number) {
  if (east === 0 && north === 0) return
  if (east !== 0 && north !== 0 && Math.abs(east) !== 0.7) return
  prism(parts.structure, frameAt([CENTRE[0] + east, CENTRE[1] + north], 0.12, 0.12), TOWER_HEIGHT + 0.15, TOWER_HEIGHT + 0.4, BRICK, BRICK)
}

function addMillTower(parts: PocketParts) {
  const frame = frameAt(CENTRE, 0.8, 0.8)
  const ring = rectangleRing(frame) as [number, number][]
  prism(parts.structure, frame, WALL_HEIGHT - 0.3, TOWER_HEIGHT, BRICK, BRICK)
  prism(parts.structure, frameAt(CENTRE, 0.9, 0.9), TOWER_HEIGHT, TOWER_HEIGHT + 0.15, SANDSTONE, SANDSTONE)
  for (const east of [-0.7, 0, 0.7]) for (const north of [-0.7, 0, 0.7]) addMerlon(parts, east, north)
  addWindowRow(parts.details, ring[0], ring[1], { bottomHeight: TOWER_HEIGHT - 1.2, width: 0.25, height: 0.6, spacing: 1 }, 1)
}

function addEntranceCannons(parts: PocketParts) {
  for (const east of [2.9, 6.3]) {
    asEntity('cannon', () => {
      prism(parts.structure, frameAt([east, 5.4], 0.35, 0.12), 0.1, 0.4, CANNON, CANNON)
      prism(parts.structure, frameAt([east - 0.25, 5.4], 0.12, 0.2), 0, 0.2, CANNON, CANNON)
    })
  }
}

export function addSteamMill(parts: PocketParts) {
  asEntity('building', () => {
    addMillBody(parts)
    addMillTower(parts)
  })
  addEntranceCannons(parts)
}
