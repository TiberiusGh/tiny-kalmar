import { asEntity } from '../world/sceneEntities'
import type { UnitPoint } from '../sphericalGeometry'
import { addCourtyard } from './castleCourtyard'
import { addGateTower } from './castleGateTower'
import { addHall } from './castleHall'
import { castleLayout, type CastleLayout, type CastleOrientation } from './castleLayout'
import { addFlagPole } from './castleProps'
import { addRamp, addRampartWing, GATE_HALF_WIDTH, GATE_HEIGHT } from './castleRampart'
import { addCornerTower } from './castleTowers'
import { pointFromFrame } from './orientedFrame'
import type { TriangleSoup } from './triangleSoup'

const GATE_FLAG_TOP_HEIGHT = 3.1
const GATE_FLAG_OFFSET = 0.35
const RAMPART_FLAG_BOTTOM = 1.6

function addGateFlags(details: TriangleSoup, layout: CastleLayout) {
  for (const wing of layout.rampartWings.filter((candidate) => candidate.hasGate)) {
    const { frame } = wing
    for (const side of [-1, 1]) {
      const base = pointFromFrame(frame, side * (GATE_HALF_WIDTH + GATE_FLAG_OFFSET), -frame.halfWidth + 0.1)
      addFlagPole(details, base, RAMPART_FLAG_BOTTOM, GATE_FLAG_TOP_HEIGHT, frame.alongAxis)
    }
  }
}

function addGateTowers(structure: TriangleSoup, details: TriangleSoup, layout: CastleLayout) {
  for (const wing of layout.rampartWings.filter((candidate) => candidate.hasGate)) addGateTower(structure, details, wing, GATE_HALF_WIDTH, GATE_HEIGHT)
}

export function addCastle(
  structure: TriangleSoup,
  details: TriangleSoup,
  hallRoof: TriangleSoup,
  outline: UnitPoint[],
  orientation: CastleOrientation,
): CastleLayout {
  return asEntity('castle', () => {
    const layout = castleLayout(outline, orientation)
    layout.rampartWings.forEach((wing) => addRampartWing(structure, details, layout, wing))
    addRamp(structure, details, layout.ramp)
    addHall(structure, details, hallRoof, layout)
    addCourtyard(structure, details, layout)
    layout.towerCentres.forEach((centre) => addCornerTower(structure, details, centre, layout.frame.centre))
    addGateTowers(structure, details, layout)
    addGateFlags(details, layout)
    return layout
  })
}
