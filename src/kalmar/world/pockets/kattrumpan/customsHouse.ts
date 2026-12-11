import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { addDoor, addWindow, addWindowRow } from '../../../buildings/facade'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { hippedRoof, prism, pyramidRoof, wallBand, constantHeight } from '../../../buildings/primitives'
import { addFlagPole } from '../../furniture'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const CENTRE = [-3.5, 4.8] as [number, number]
const WALL_HEIGHT = 1.9
const ROOF_RISE = 0.9
const STUCCO = new Color('#efebdd')
const PLINTH = new Color('#b9b4a4')
const ROOF = new Color('#6e767a')
const AWNING = new Color('#4d5f58')
const BAY_OFFSETS = [-1.3, 1.3]
const DOOR = new Color('#2f5d62')
const CUPOLA = new Color('#f4ecd6')
const CUPOLA_ROOF = new Color('#3f4a52')
const GROUND_WINDOWS = { bottomHeight: 0.5, width: 0.3, height: 0.5, spacing: 0.9 }
const UPPER_WINDOWS = { bottomHeight: 1.2, width: 0.3, height: 0.45, spacing: 0.9 }

function addWalls(parts: PocketParts, ring: [number, number][]) {
  wallBand(parts.structure, ring, constantHeight(-0.2), constantHeight(0.3), PLINTH)
  wallBand(parts.structure, ring, constantHeight(0.3), constantHeight(WALL_HEIGHT), STUCCO)
}

function addFacades(parts: PocketParts, ring: [number, number][]) {
  const [southWest, southEast, northEast, northWest] = ring
  addDoor(parts.details, southWest, southEast, 0.5, 0.55, 0.95, DOOR)
  addWindowRow(parts.details, southWest, southEast, GROUND_WINDOWS, 2)
  addWindowRow(parts.details, southWest, southEast, UPPER_WINDOWS)
  for (const [start, end] of [
    [southEast, northEast],
    [northEast, northWest],
    [northWest, southWest],
  ]) {
    addWindowRow(parts.details, start, end, GROUND_WINDOWS)
    addWindowRow(parts.details, start, end, UPPER_WINDOWS)
  }
}

function addArcadeAwnings(parts: PocketParts) {
  const frontNorth = CENTRE[1] - 1.4
  for (const east of BAY_OFFSETS) prism(parts.details, frameAt([CENTRE[0] + east, frontNorth - 0.02], 0.5, 0.03), 0.9, 1.0, AWNING, AWNING)
  for (const east of BAY_OFFSETS) prism(parts.details, frameAt([CENTRE[0] + east, frontNorth - 0.01], 0.5, 0.02), 0.3, WALL_HEIGHT, PLINTH, PLINTH)
}

function addClockCupola(parts: PocketParts) {
  const frame = frameAt(CENTRE, 0.35, 0.35)
  const ring = rectangleRing(frame)
  prism(parts.structure, frame, WALL_HEIGHT + ROOF_RISE - 0.3, WALL_HEIGHT + ROOF_RISE + 0.55, CUPOLA, CUPOLA)
  pyramidRoof(parts.structure, ring, WALL_HEIGHT + ROOF_RISE + 0.55, 0.45, 0.03, CUPOLA_ROOF)
  addWindow(parts.details, ring[0], ring[1], 0.5, { bottomHeight: WALL_HEIGHT + ROOF_RISE + 0.05, width: 0.3, height: 0.3, spacing: 1 })
}

export function addCustomsHouse(parts: PocketParts) {
  asEntity('building', () => {
    const frame = frameAt(CENTRE, 2.4, 1.4)
    const ring = rectangleRing(frame) as [number, number][]
    addWalls(parts, ring)
    hippedRoof(parts.structure, frame, WALL_HEIGHT, ROOF_RISE, 0.2, ROOF)
    addFacades(parts, ring)
    addArcadeAwnings(parts)
    addClockCupola(parts)
    addFlagPole(parts.structure, [-1.1, 5.3])
    parts.footprints.push(...buildingFootprints(ring))
  })
}
