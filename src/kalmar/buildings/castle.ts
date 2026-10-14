import { asEntity } from '../world/sceneEntities'
import { Color } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { addWindowRow } from './facade'
import { addCourtyard } from './castleCourtyard'
import { addHall } from './castleHall'
import { castleLayout, TOWER_RADIUS, type CastleLayout, type CastleOrientation } from './castleLayout'
import { addFlagPole } from './castleProps'
import { addRamp, addRampartWing, GATE_HALF_WIDTH } from './castleRampart'
import { circleRing, pointFromFrame } from './orientedFrame'
import { lathe, type LatheStep } from './primitives'
import type { TriangleSoup } from './triangleSoup'

const COPPER = new Color('#a9cebd')
const TOWER_COLOR = new Color('#f1d9c9')
const TOWER_FOOT_COLOR = new Color('#b3a89a')
const TOWER_FOOT_HEIGHT = 0.9
const SPIRE_TOP_OFFSET = 2.7
const SINK_DEPTH = 0.3
const TOWER_SEGMENTS = 12
const TOWER_BODY_HEIGHT = 4
const TOWER_SLIT_ROW = { bottomHeight: 2.0, width: 0.14, height: 0.4, spacing: 0.36 }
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
  const radiusRatios = [0.94, 1.2, 1.08, 0.66, 0.34, 0.26]
  const heightOffsets = [0, 0.26, 0.6, 0.95, 1.3, 1.4]
  return radiusRatios.map((ratio, index) => ({ radius: TOWER_RADIUS * ratio, height: TOWER_BODY_HEIGHT + heightOffsets[index] }))
}

function lanternProfile(): LatheStep[] {
  return [{ radius: 0.2, height: TOWER_BODY_HEIGHT + 1.4 }, { radius: 0.2, height: TOWER_BODY_HEIGHT + 1.85 }]
}

function spireProfile(): LatheStep[] {
  return [
    { radius: 0.28, height: TOWER_BODY_HEIGHT + 1.85 },
    { radius: 0.09, height: TOWER_BODY_HEIGHT + 2.3 },
    { radius: 0, height: TOWER_BODY_HEIGHT + SPIRE_TOP_OFFSET },
  ]
}

function towerFootProfile(): LatheStep[] {
  return [
    { radius: TOWER_RADIUS + 0.06, height: -SINK_DEPTH },
    { radius: TOWER_RADIUS + 0.06, height: TOWER_FOOT_HEIGHT },
    { radius: TOWER_RADIUS, height: TOWER_FOOT_HEIGHT + 0.08 },
  ]
}

function addCornerTower(structure: TriangleSoup, details: TriangleSoup, centre: UnitPoint) {
  lathe(structure, centre, towerBodyProfile(), TOWER_SEGMENTS, TOWER_COLOR)
  lathe(structure, centre, towerFootProfile(), TOWER_SEGMENTS, TOWER_FOOT_COLOR)
  lathe(structure, centre, onionProfile(), TOWER_SEGMENTS, COPPER)
  lathe(structure, centre, lanternProfile(), 6, TOWER_COLOR)
  lathe(structure, centre, spireProfile(), 6, COPPER)
  const ring = circleRing(centre, TOWER_RADIUS, TOWER_SEGMENTS, 0)
  for (let edge = 0; edge < TOWER_SEGMENTS; edge += 3) addWindowRow(details, ring[edge], ring[(edge + 1) % TOWER_SEGMENTS], TOWER_SLIT_ROW)
  const spireHeight = TOWER_BODY_HEIGHT + SPIRE_TOP_OFFSET
  addFlagPole(details, centre, spireHeight - 0.2, spireHeight + 0.6, TOWER_FLAG_DIRECTION)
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
  return asEntity('castle', () => {
    const layout = castleLayout(outline, orientation)
    layout.rampartWings.forEach((wing) => addRampartWing(structure, details, layout, wing))
    addRamp(structure, details, layout.ramp)
    addHall(structure, details, hallRoof, layout)
    addCourtyard(structure, details, layout)
    layout.towerCentres.forEach((centre) => addCornerTower(structure, details, centre))
    addGateFlags(details, layout)
    return layout
  })
}
