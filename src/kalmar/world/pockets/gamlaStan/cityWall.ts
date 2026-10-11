import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { pointFromFrame, rectangleRing, subFrame, type OrientedFrame } from '../../../buildings/orientedFrame'
import { lathe, prism, pyramidRoof, surfacePoint } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { addTerrace } from '../../terraces'
import { addTerraceRamp, addTerraceTopPad } from '../shared/terraceRamp'

const STONE = new Color('#d8d2bf')
const SLATE = new Color('#4e4b4a')
const COPPER = new Color('#6fa08c')
const GRASS = new Color('#6fa64a')
const GATE_CENTRE: UnitPoint = [-7.7, -5.9]
const WALL_HEADING_DEGREES = 130
const RAMPART_HALF_WIDTH = 0.8
const RAMPART_HEIGHT = 0.8
const RAMP_HALF_WIDTH = 0.55
const RAMP_SIDE = -1
const RAMP_RUN = 2.4
const RAMP_COLOR = new Color('#8fb560')
const RAMPART_END_GAP = 0.9
const PASSAGE_HALF_WIDTH = 0.85
const PASSAGE_HEIGHT = 1.5
const PIER_WIDTH = 1
const GATEHOUSE_HALF_DEPTH = 0.55
const GATEHOUSE_HEIGHT = 3.1
const BASTION_DISTANCE = 4.4
const BASTION_PROFILE = [
  { radius: 1.45, height: -0.3 },
  { radius: 1.45, height: 0.1 },
  { radius: 1.1, height: RAMPART_HEIGHT },
  { radius: 0.9, height: RAMPART_HEIGHT },
  { radius: 0, height: RAMPART_HEIGHT },
]
const GATE_DOME = [
  { radius: 0.3, height: GATEHOUSE_HEIGHT + 0.6 },
  { radius: 0.3, height: GATEHOUSE_HEIGHT + 0.8 },
  { radius: 0.18, height: GATEHOUSE_HEIGHT + 1.15 },
  { radius: 0, height: GATEHOUSE_HEIGHT + 1.5 },
]

function gateFrame(): OrientedFrame {
  return frameAt(GATE_CENTRE, PASSAGE_HALF_WIDTH + PIER_WIDTH, GATEHOUSE_HALF_DEPTH, WALL_HEADING_DEGREES)
}

function rampartFrame(gate: OrientedFrame, startAlong: number, endAlong: number): OrientedFrame {
  const centre = pointFromFrame(gate, (startAlong + endAlong) / 2, 0)
  return frameAt(centre, Math.abs(endAlong - startAlong) / 2, RAMPART_HALF_WIDTH, WALL_HEADING_DEGREES)
}

function addRampart(parts: PocketParts, frame: OrientedFrame, hasRamp: boolean) {
  addTerrace(parts, {
    frame,
    height: RAMPART_HEIGHT,
    topColor: GRASS,
    stairs: [],
  })
  addTerraceTopPad(parts, frame, RAMPART_HEIGHT, GRASS)
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
  if (!hasRamp) return
  addTerraceRamp(parts, {
    foot: pointFromFrame(frame, 0, -(RAMPART_HALF_WIDTH + RAMP_RUN)),
    top: pointFromFrame(frame, 0, -RAMPART_HALF_WIDTH),
    halfWidth: RAMP_HALF_WIDTH,
    height: RAMPART_HEIGHT,
    color: RAMP_COLOR,
  })
}

function addGatehouse(parts: PocketParts, gate: OrientedFrame) {
  for (const side of [-1, 1]) {
    const pier = subFrame(gate, [side * (PASSAGE_HALF_WIDTH + PIER_WIDTH / 2), 0], [PIER_WIDTH / 2, GATEHOUSE_HALF_DEPTH])
    prism(parts.structure, pier, -0.3, GATEHOUSE_HEIGHT, STONE, STONE)
    parts.footprints.push(...buildingFootprints(rectangleRing(pier)))
  }
  const lintel = subFrame(gate, [0, 0], [PASSAGE_HALF_WIDTH + 0.05, GATEHOUSE_HALF_DEPTH])
  prism(parts.structure, lintel, PASSAGE_HEIGHT, GATEHOUSE_HEIGHT, STONE, STONE)
  const roofFrame = subFrame(gate, [0, 0], [gate.halfLength, GATEHOUSE_HALF_DEPTH])
  pyramidRoof(parts.structure, rectangleRing(roofFrame), GATEHOUSE_HEIGHT, 1, 0, SLATE)
  lathe(parts.structure, GATE_CENTRE, GATE_DOME, 8, COPPER)
}

function addBastion(parts: PocketParts, centre: UnitPoint) {
  lathe(parts.structure, centre, BASTION_PROFILE, 10, GRASS)
  parts.footprints.push({ position: surfacePoint(centre, 0), radius: 1.45 })
}

export function addCityWall(parts: PocketParts) {
  const gate = gateFrame()
  const wallStart = PASSAGE_HALF_WIDTH + PIER_WIDTH
  for (const side of [-1, 1]) {
    addRampart(parts, rampartFrame(gate, side * wallStart, side * (BASTION_DISTANCE - RAMPART_END_GAP)), side === RAMP_SIDE)
    addBastion(parts, pointFromFrame(gate, side * BASTION_DISTANCE, 0))
  }
  addGatehouse(parts, gate)
}

export function rampartRoute(): UnitPoint[] {
  const frame = rampartFrame(gateFrame(), -(PASSAGE_HALF_WIDTH + PIER_WIDTH), -(BASTION_DISTANCE - RAMPART_END_GAP))
  return [
    [-4.4, -3.2],
    pointFromFrame(frame, 0, -(RAMPART_HALF_WIDTH + RAMP_RUN + 1.2)),
    pointFromFrame(frame, 0, -(RAMPART_HALF_WIDTH + RAMP_RUN / 2)),
    pointFromFrame(frame, 0, 0),
    pointFromFrame(frame, frame.halfLength - 0.3, 0),
  ]
}
