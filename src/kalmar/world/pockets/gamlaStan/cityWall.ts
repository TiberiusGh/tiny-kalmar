import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { pointFromFrame, rectangleRing } from '../../../buildings/orientedFrame'
import { lathe, prism, pyramidRoof, surfacePoint } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const STONE = new Color('#d8c9a8')
const DARK_STONE = new Color('#bfae8c')
const ROOF = new Color('#b5503c')
const WALL_Y = -7.4
const WALL_HALF_THICKNESS = 0.4
const WALL_HEIGHT = 2.2
const MERLON_HEIGHT = 0.35
const MERLON_SPACING = 0.7
const GATE_CENTRE_X = -6
const PASSAGE_HALF_WIDTH = 0.85
const PASSAGE_HEIGHT = 1.5
const PIER_WIDTH = 1
const GATEHOUSE_HALF_DEPTH = 0.55
const GATEHOUSE_HEIGHT = 3.1
const BASTION_CENTRE: UnitPoint = [-9.2, WALL_Y]
const BASTION_RADIUS = 1.2
const BASTION_SEGMENTS = 10
const BASTION_PROFILE = [
  { radius: BASTION_RADIUS, height: -0.3 },
  { radius: BASTION_RADIUS, height: 2.9 },
  { radius: 1.35, height: 2.9 },
  { radius: 1.35, height: 3.2 },
]
const BASTION_ROOF_PROFILE = [
  { radius: 1.4, height: 3.2 },
  { radius: 1.4, height: 3.35 },
  { radius: 0.55, height: 4.1 },
  { radius: 0, height: 4.7 },
]

function addWallStretch(parts: PocketParts, start: UnitPoint, end: UnitPoint) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1])
  const headingDegrees = (Math.atan2(end[1] - start[1], end[0] - start[0]) * 180) / Math.PI
  const centre: UnitPoint = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
  const frame = frameAt(centre, length / 2, WALL_HALF_THICKNESS, headingDegrees)
  prism(parts.structure, frame, -0.3, WALL_HEIGHT, STONE, DARK_STONE)
  for (let along = -frame.halfLength + 0.2; along < frame.halfLength - 0.1; along += MERLON_SPACING) {
    const merlon = frameAt(pointFromFrame(frame, along, 0), 0.2, WALL_HALF_THICKNESS, headingDegrees)
    prism(parts.structure, merlon, WALL_HEIGHT, WALL_HEIGHT + MERLON_HEIGHT, STONE, STONE)
  }
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
}

function addGatehouse(parts: PocketParts) {
  for (const side of [-1, 1]) {
    const pierCentre = GATE_CENTRE_X + side * (PASSAGE_HALF_WIDTH + PIER_WIDTH / 2)
    prism(parts.structure, frameAt([pierCentre, WALL_Y], PIER_WIDTH / 2, GATEHOUSE_HALF_DEPTH), -0.3, GATEHOUSE_HEIGHT, STONE, STONE)
    const corbel = frameAt([GATE_CENTRE_X + side * (PASSAGE_HALF_WIDTH - 0.2), WALL_Y], 0.2, GATEHOUSE_HALF_DEPTH)
    prism(parts.structure, corbel, PASSAGE_HEIGHT - 0.3, PASSAGE_HEIGHT, DARK_STONE, DARK_STONE)
  }
  const lintel = frameAt([GATE_CENTRE_X, WALL_Y], PASSAGE_HALF_WIDTH, GATEHOUSE_HALF_DEPTH)
  prism(parts.structure, lintel, PASSAGE_HEIGHT, GATEHOUSE_HEIGHT, STONE, STONE)
  const roofFrame = frameAt([GATE_CENTRE_X, WALL_Y], PASSAGE_HALF_WIDTH + PIER_WIDTH, GATEHOUSE_HALF_DEPTH + 0.1)
  pyramidRoof(parts.structure, rectangleRing(roofFrame), GATEHOUSE_HEIGHT, 1.1, 0.12, ROOF)
}

function addBastion(parts: PocketParts) {
  lathe(parts.structure, BASTION_CENTRE, BASTION_PROFILE, BASTION_SEGMENTS, STONE)
  lathe(parts.structure, BASTION_CENTRE, BASTION_ROOF_PROFILE, BASTION_SEGMENTS, ROOF)
  parts.footprints.push({ position: surfacePoint(BASTION_CENTRE, 0), radius: BASTION_RADIUS })
}

export function addCityWall(parts: PocketParts) {
  addWallStretch(parts, BASTION_CENTRE, [GATE_CENTRE_X - PASSAGE_HALF_WIDTH - PIER_WIDTH, WALL_Y])
  addWallStretch(parts, BASTION_CENTRE, [BASTION_CENTRE[0], -4.4])
  addWallStretch(parts, [GATE_CENTRE_X + PASSAGE_HALF_WIDTH + PIER_WIDTH, WALL_Y], [-3.9, WALL_Y])
  addGatehouse(parts)
  addBastion(parts)
}
