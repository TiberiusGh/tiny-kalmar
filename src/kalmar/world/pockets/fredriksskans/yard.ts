import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { hippedRoof, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addDiscPad, addLampPost, addTrees, frameAt, PLAZA_LIFT } from '../../decor'
import { addFlagPole } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const TRACK_COLOR = new Color('#b8503f')
const PITCH_COLOR = new Color('#6fc04a')
const PILLAR_COLOR = new Color('#c4a47e')
const GABLE_COLOR = new Color('#c9b4b8')
const TERRACOTTA_COLOR = new Color('#c4503a')
const STAND_SEAT_COLOR = new Color('#b05a4a')
const STAND_WALL_COLOR = new Color('#e4dccf')
const STAND_ROOF_COLOR = new Color('#efeae0')
const MAST_COLOR = new Color('#f3f1ea')
const GOAL_COLOR = new Color('#f3efe2')
const TRACK_RADIUS = 3.4
const PITCH_RADIUS = 2.6
const GOAL_OFFSET = 1.9
const PILLAR_HALF_SIZE = 0.3
const PILLAR_SPREAD = 1.35
const PILLAR_HEIGHT = 1.5
const GABLE_HEIGHT = 0.5
const STAND_CENTRE: UnitPoint = [-5.5, -1]
const MAST_SPOTS: UnitPoint[] = [[-3.5, -3.8], [-3.6, 2.6], [3.8, 1.6], [3.4, -3.4]]
const MAST_HEIGHT = 3
const OAK_SPOTS: UnitPoint[] = [[5.9, 2.2], [-1.1, 6.2], [-5.45, 3.15], [3.15, -5.45], [5.9, -2.15]]

export function addGateHouse(parts: PocketParts, centre: UnitPoint, travelDegrees: number) {
  const headingDegrees = travelDegrees + 90
  const across = ((headingDegrees) * Math.PI) / 180
  for (const side of [-1, 1]) {
    const pillarCentre: UnitPoint = [centre[0] + Math.cos(across) * side * PILLAR_SPREAD, centre[1] + Math.sin(across) * side * PILLAR_SPREAD]
    const frame = frameAt(pillarCentre, PILLAR_HALF_SIZE, PILLAR_HALF_SIZE, headingDegrees)
    prism(parts.structure, frame, -0.1, PILLAR_HEIGHT, PILLAR_COLOR, PILLAR_COLOR)
    parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
  }
  const beam = frameAt(centre, PILLAR_SPREAD + PILLAR_HALF_SIZE, PILLAR_HALF_SIZE, headingDegrees)
  prism(parts.structure, beam, PILLAR_HEIGHT - 0.1, PILLAR_HEIGHT + GABLE_HEIGHT, GABLE_COLOR, GABLE_COLOR)
  hippedRoof(parts.structure, frameAt(centre, PILLAR_SPREAD + PILLAR_HALF_SIZE, PILLAR_HALF_SIZE, headingDegrees), PILLAR_HEIGHT + GABLE_HEIGHT, 0.5, 0.05, TERRACOTTA_COLOR)
}

function addGoal(structure: PocketParts['structure'], side: number) {
  const goalLine = side * GOAL_OFFSET
  for (const end of [-1, 1]) prism(structure, frameAt([goalLine, end * 0.35], 0.04, 0.04), -0.05, 0.7, GOAL_COLOR, GOAL_COLOR)
  prism(structure, frameAt([goalLine, 0], 0.04, 0.39), 0.66, 0.74, GOAL_COLOR, GOAL_COLOR)
}

function addGrandstand(parts: PocketParts) {
  const seating = frameAt([STAND_CENTRE[0] + 0.25, STAND_CENTRE[1]], 2.2, 0.35, 90)
  const back = frameAt([STAND_CENTRE[0] - 0.3, STAND_CENTRE[1]], 2.2, 0.3, 90)
  const roof = frameAt([STAND_CENTRE[0] - 0.05, STAND_CENTRE[1]], 2.3, 0.65, 90)
  prism(parts.structure, seating, -0.1, 0.6, STAND_SEAT_COLOR, STAND_SEAT_COLOR)
  prism(parts.structure, back, -0.1, 1.5, STAND_WALL_COLOR, STAND_WALL_COLOR)
  prism(parts.structure, roof, 1.5, 1.65, STAND_ROOF_COLOR, STAND_ROOF_COLOR)
  parts.footprints.push(...buildingFootprints(rectangleRing(roof)))
}

function addFloodlightMasts(structure: PocketParts['structure']) {
  for (const spot of MAST_SPOTS) {
    prism(structure, frameAt(spot, 0.08, 0.08), -0.1, MAST_HEIGHT, MAST_COLOR, MAST_COLOR)
    prism(structure, frameAt(spot, 0.14, 0.1), MAST_HEIGHT - 0.1, MAST_HEIGHT + 0.2, MAST_COLOR, MAST_COLOR)
  }
}

export function addSportsGround(parts: PocketParts) {
  addDiscPad(parts.details, [0, 0], TRACK_RADIUS, PLAZA_LIFT, TRACK_COLOR)
  addDiscPad(parts.details, [0, 0], PITCH_RADIUS, PLAZA_LIFT + 0.01, PITCH_COLOR)
  addGoal(parts.structure, -1)
  addGoal(parts.structure, 1)
  addGrandstand(parts)
  addFloodlightMasts(parts.structure)
}

export function addGroundFurniture(parts: PocketParts) {
  addTrees(parts, OAK_SPOTS, 8200)
  addFlagPole(parts.structure, [1.2, -5.2])
  addLampPost(parts.structure, [-1.4, 3.6])
  addLampPost(parts.structure, [3.1, 3.7])
  addBench(parts.structure, [-3.6, 0.2], 270)
}
