import { Color } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { addDoor, addWindowRow } from './facade'
import { orientedFrame, rectangleRing, subFrame, type OrientedFrame } from './orientedFrame'
import { constantHeight, hippedRoof, lathe, prism, wallBand, type LatheStep } from './primitives'
import type { TriangleSoup } from './triangleSoup'

const STUCCO = new Color('#f1e8d0')
const PLINTH = new Color('#cdbf9f')
const BELT = new Color('#e0d2b0')
const COPPER = new Color('#6e8f7d')
const DOOR = new Color('#5b3b2b')
const BODY_HEIGHT = 2.2
const PLINTH_HEIGHT = 0.3
const SINK_DEPTH = 0.3
const ROOF_RISE = 1.35
const ROOF_OVERHANG = 0.12
const TOWER_HALF_SIZE = 0.45
const TOWER_HEIGHT = 3.95
const TOWER_SLIT_ROW = { bottomHeight: 2.7, width: 0.16, height: 0.55, spacing: 0.7 }
const BODY_WINDOW_ROW = { bottomHeight: 0.75, width: 0.26, height: 0.95, spacing: 0.75 }
const DRUM_SEGMENTS = 8
const DRUM_START_ANGLE = Math.PI / 8

const DRUM_PROFILE: LatheStep[] = [
  { radius: 0.38, height: TOWER_HEIGHT },
  { radius: 0.38, height: 4.5 },
]
const DOME_PROFILE: LatheStep[] = [
  { radius: 0.5, height: 4.5 },
  { radius: 0.5, height: 4.58 },
  { radius: 0.42, height: 4.7 },
  { radius: 0.32, height: 4.95 },
  { radius: 0.18, height: 5.15 },
  { radius: 0.14, height: 5.2 },
  { radius: 0.14, height: 5.45 },
  { radius: 0.2, height: 5.5 },
  { radius: 0.2, height: 5.58 },
  { radius: 0.07, height: 5.7 },
  { radius: 0.05, height: 5.75 },
  { radius: 0, height: 6.15 },
]

function addCornerTower(structure: TriangleSoup, details: TriangleSoup, frame: OrientedFrame, along: number, across: number) {
  const tower = subFrame(frame, [along, across], [TOWER_HALF_SIZE, TOWER_HALF_SIZE])
  const cornice = subFrame(frame, [along, across], [TOWER_HALF_SIZE + 0.05, TOWER_HALF_SIZE + 0.05])
  prism(structure, tower, -SINK_DEPTH, TOWER_HEIGHT, STUCCO, STUCCO)
  prism(structure, cornice, TOWER_HEIGHT - 0.12, TOWER_HEIGHT, BELT, BELT)
  const towerRing = rectangleRing(tower)
  towerRing.forEach((start, index) => addWindowRow(details, start, towerRing[(index + 1) % towerRing.length], TOWER_SLIT_ROW))
  const centre = tower.centre
  lathe(structure, centre, DRUM_PROFILE, DRUM_SEGMENTS, STUCCO, DRUM_START_ANGLE)
  lathe(structure, centre, DOME_PROFILE, DRUM_SEGMENTS, COPPER, DRUM_START_ANGLE)
}

export function addCathedral(structure: TriangleSoup, details: TriangleSoup, outline: UnitPoint[]) {
  const frame = orientedFrame(outline)
  const bodyRing = rectangleRing(frame)
  wallBand(structure, bodyRing, constantHeight(-SINK_DEPTH), constantHeight(PLINTH_HEIGHT), PLINTH)
  wallBand(structure, bodyRing, constantHeight(PLINTH_HEIGHT), constantHeight(BODY_HEIGHT), STUCCO)
  hippedRoof(structure, frame, BODY_HEIGHT, ROOF_RISE, ROOF_OVERHANG, COPPER)
  addWindowRow(details, bodyRing[0], bodyRing[1], BODY_WINDOW_ROW)
  addWindowRow(details, bodyRing[2], bodyRing[3], BODY_WINDOW_ROW)
  addDoor(details, bodyRing[3], bodyRing[0], 0.5, 0.45, 0.8, DOOR)
  addDoor(details, bodyRing[1], bodyRing[2], 0.5, 0.45, 0.8, DOOR)
  for (const alongSign of [-1, 1]) {
    for (const acrossSign of [-1, 1]) {
      addCornerTower(structure, details, frame, alongSign * (frame.halfLength - TOWER_HALF_SIZE), acrossSign * (frame.halfWidth - TOWER_HALF_SIZE))
    }
  }
}
