import { Color } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { addWindowRow } from './facade'
import { addCourtyard } from './castleCourtyard'
import { addHall } from './castleHall'
import { castleLayout, TOWER_RADIUS, type CastleLayout, type CastleOrientation } from './castleLayout'
import { addFlagPole } from './castleProps'
import { addRamp, addRampartWing, GATE_HALF_WIDTH, WALL_COLOR } from './castleRampart'
import { circleRing, pointFromFrame } from './orientedFrame'
import { lathe, type LatheStep } from './primitives'
import type { TriangleSoup } from './triangleSoup'

const COPPER = new Color('#6e9a86')
const SINK_DEPTH = 0.3
const TOWER_SEGMENTS = 12
const TOWER_BODY_HEIGHT = 3.4
const TOWER_SLIT_ROW = { bottomHeight: 1.7, width: 0.14, height: 0.4, spacing: 0.36 }
const TOWER_FLAG_DIRECTION: UnitPoint = [1, 0]
const GATE_FLAG_TOP_HEIGHT = 3.1
const GATE_FLAG_OFFSET = 0.35
const RAMPART_FLAG_BOTTOM = 1.6

function towerBodyProfile(): LatheStep[] {
  return [
    { radius: TOWER_RADIUS, height: -SINK_DEPTH },
    { radius: TOWER_RADIUS, height: TOWER_BODY_HEIGHT - 0.2 },
    { radius: TOWER_RADIUS + 0.09, height: TOWER_BODY_HEIGHT - 0.15 },
    { radius: TOWER_RADIUS + 0.09, height: TOWER_BODY_HEIGHT },
    { radius: TOWER_RADIUS - 0.05, height: TOWER_BODY_HEIGHT },
  ]
}

function onionProfile(): LatheStep[] {
  const radiusRatios = [0.94, 1.13, 1.03, 0.68, 0.32, 0.13, 0]
  const heightOffsets = [0, 0.22, 0.5, 0.8, 1.1, 1.45, 1.95]
  return radiusRatios.map((ratio, index) => ({ radius: TOWER_RADIUS * ratio, height: TOWER_BODY_HEIGHT + heightOffsets[index] }))
}

function addCornerTower(structure: TriangleSoup, details: TriangleSoup, centre: UnitPoint) {
  lathe(structure, centre, towerBodyProfile(), TOWER_SEGMENTS, WALL_COLOR)
  lathe(structure, centre, onionProfile(), TOWER_SEGMENTS, COPPER)
  const ring = circleRing(centre, TOWER_RADIUS, TOWER_SEGMENTS, 0)
  for (let edge = 0; edge < TOWER_SEGMENTS; edge += 3) addWindowRow(details, ring[edge], ring[(edge + 1) % TOWER_SEGMENTS], TOWER_SLIT_ROW)
  const spireHeight = TOWER_BODY_HEIGHT + 1.95
  addFlagPole(details, centre, spireHeight - 0.2, spireHeight + 0.8, TOWER_FLAG_DIRECTION)
}

function addGateFlags(details: TriangleSoup, layout: CastleLayout) {
  for (const wing of layout.rampartWings.filter((candidate) => candidate.hasGate)) {
    const { frame } = wing
    for (const side of [-1, 1]) {
      const base = pointFromFrame(frame, side * (GATE_HALF_WIDTH + GATE_FLAG_OFFSET), -frame.halfWidth + 0.1)
      addFlagPole(details, base, RAMPART_FLAG_BOTTOM, GATE_FLAG_TOP_HEIGHT, frame.alongAxis)
    }
  }
}

export function addCastle(structure: TriangleSoup, details: TriangleSoup, hallRoof: TriangleSoup, outline: UnitPoint[], orientation: CastleOrientation): CastleLayout {
  const layout = castleLayout(outline, orientation)
  layout.rampartWings.forEach((wing) => addRampartWing(structure, details, layout, wing))
  addRamp(structure, details, layout.ramp)
  addHall(structure, details, hallRoof, layout)
  addCourtyard(structure, details, layout)
  layout.towerCentres.forEach((centre) => addCornerTower(structure, details, centre))
  addGateFlags(details, layout)
  return layout
}
