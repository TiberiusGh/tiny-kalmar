import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { pointFromFrame, rectangleRing, subFrame, type OrientedFrame } from '../../../buildings/orientedFrame'
import { lathe, prism, pyramidRoof, surfacePoint } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const STONE = new Color('#d8d2bf')
const DARK_STONE = new Color('#c4c4bc')
const SLATE = new Color('#4e4b4a')
const COPPER = new Color('#6fa08c')
const GRASS = new Color('#6fa64a')
const GATE_CENTRE: UnitPoint = [-7.7, -5.9]
const WALL_HEADING_DEGREES = 130
const WALL_HALF_THICKNESS = 0.4
const WALL_HEIGHT = 2.2
const MERLON_HEIGHT = 0.35
const MERLON_SPACING = 0.7
const PASSAGE_HALF_WIDTH = 0.85
const PASSAGE_HEIGHT = 1.5
const PIER_WIDTH = 1
const GATEHOUSE_HALF_DEPTH = 0.55
const GATEHOUSE_HEIGHT = 3.1
const BASTION_DISTANCE = 4.4
const BASTION_PROFILE = [
  { radius: 1.45, height: -0.3 },
  { radius: 1.45, height: 0.1 },
  { radius: 1.1, height: 0.9 },
  { radius: 0.9, height: 1.1 },
  { radius: 0, height: 1.1 },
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

function addWallStretch(parts: PocketParts, gate: OrientedFrame, startAlong: number, endAlong: number) {
  const centre = pointFromFrame(gate, (startAlong + endAlong) / 2, 0)
  const frame = frameAt(centre, Math.abs(endAlong - startAlong) / 2, WALL_HALF_THICKNESS, WALL_HEADING_DEGREES)
  prism(parts.structure, frame, -0.3, WALL_HEIGHT, STONE, DARK_STONE)
  for (let along = -frame.halfLength + 0.2; along < frame.halfLength - 0.1; along += MERLON_SPACING) {
    const merlon = frameAt(pointFromFrame(frame, along, 0), 0.2, WALL_HALF_THICKNESS, WALL_HEADING_DEGREES)
    prism(parts.structure, merlon, WALL_HEIGHT, WALL_HEIGHT + MERLON_HEIGHT, STONE, STONE)
  }
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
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
    addWallStretch(parts, gate, side * wallStart, side * BASTION_DISTANCE)
    addBastion(parts, pointFromFrame(gate, side * BASTION_DISTANCE, 0))
  }
  addGatehouse(parts, gate)
}
