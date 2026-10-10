import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { prism } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addDiscPad, addLampPost, addTrees, frameAt, PLAZA_LIFT } from '../../decor'
import { addFlagPole } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { addSlantedBox } from '../../slantedBox'
import { TIERS, TOP_HEIGHT, tipPoint } from './earthwork'

const TRACK_COLOR = new Color('#c8745a')
const PITCH_COLOR = new Color('#8fc860')
const GRAVEL_COLOR = new Color('#cbb98e')
const GRAVEL_SIDE_COLOR = new Color('#a89a74')
const STONE_COLOR = new Color('#c9c2b0')
const STONE_CAP_COLOR = new Color('#b8b19f')
const GOAL_COLOR = new Color('#f3efe2')
const TRACK_RADIUS = 2.5
const PITCH_RADIUS = 1.9
const GOAL_OFFSET = 1.3
const GATE_POST_HALF_SIZE = 0.25
const GATE_POST_SPREAD = 0.85
const GATE_POST_HEIGHT = 1.4
const GATE_LINTEL_HEIGHT = 0.35
const PATH_HALF_WIDTH = 0.7
const RAMP_START_RADIUS = 5
const RAMP_END_RADIUS = 3.3
const RAMP_SINK_DEPTH = 0.2
const OAK_RADIUS = 6.2
const OAK_ANGLES_DEGREES = [0, 70, 170, 205, 235, 320]
const LAMP_ANGLE_OFFSET_DEGREES = 13
const BENCH_SPOTS: { angleDegrees: number; headingDegrees: number }[] = [
  { angleDegrees: 250, headingDegrees: 70 },
  { angleDegrees: 15, headingDegrees: 105 },
]

function polar(radius: number, angleDegrees: number): UnitPoint {
  const angle = (angleDegrees * Math.PI) / 180
  return [Math.cos(angle) * radius, Math.sin(angle) * radius]
}

export function mountPoint(valleyAngleDegrees: number): UnitPoint {
  return polar(RAMP_START_RADIUS, valleyAngleDegrees)
}

export function addMoundRamp(structure: TriangleSoup, valleyAngleDegrees: number) {
  const rampHeightAt = (point: UnitPoint) => {
    const fraction = (RAMP_START_RADIUS - Math.hypot(point[0], point[1])) / (RAMP_START_RADIUS - RAMP_END_RADIUS)
    return TOP_HEIGHT * Math.min(1, Math.max(0, fraction))
  }
  addSlantedBox(structure, {
    start: polar(RAMP_START_RADIUS, valleyAngleDegrees),
    end: polar(RAMP_END_RADIUS, valleyAngleDegrees),
    halfWidth: PATH_HALF_WIDTH,
    bottomHeightAt: () => -RAMP_SINK_DEPTH,
    topHeightAt: rampHeightAt,
    sideColor: GRAVEL_SIDE_COLOR,
    topColor: GRAVEL_COLOR,
  })
}

export function addStoneGate(parts: PocketParts, from: UnitPoint, to: UnitPoint) {
  const centre: UnitPoint = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]
  const travel = Math.atan2(to[1] - from[1], to[0] - from[0])
  const headingDegrees = (travel * 180) / Math.PI + 90
  for (const side of [-1, 1]) {
    const postCentre: UnitPoint = [centre[0] + Math.cos(travel + Math.PI / 2) * side * GATE_POST_SPREAD, centre[1] + Math.sin(travel + Math.PI / 2) * side * GATE_POST_SPREAD]
    const frame = frameAt(postCentre, GATE_POST_HALF_SIZE, GATE_POST_HALF_SIZE, headingDegrees)
    prism(parts.structure, frame, -0.1, GATE_POST_HEIGHT, STONE_COLOR, STONE_CAP_COLOR)
    parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
  }
  const lintel = frameAt(centre, GATE_POST_SPREAD + GATE_POST_HALF_SIZE, GATE_POST_HALF_SIZE, headingDegrees)
  prism(parts.structure, lintel, GATE_POST_HEIGHT, GATE_POST_HEIGHT + GATE_LINTEL_HEIGHT, STONE_COLOR, STONE_CAP_COLOR)
}

function addGoal(structure: TriangleSoup, side: number) {
  const goalLine = side * GOAL_OFFSET
  for (const end of [-1, 1]) {
    prism(structure, frameAt([goalLine, end * 0.3], 0.04, 0.04), TOP_HEIGHT - 0.05, TOP_HEIGHT + 0.7, GOAL_COLOR, GOAL_COLOR)
  }
  prism(structure, frameAt([goalLine, 0], 0.04, 0.34), TOP_HEIGHT + 0.62, TOP_HEIGHT + 0.7, GOAL_COLOR, GOAL_COLOR)
}

export function addSportsGround(parts: PocketParts) {
  addDiscPad(parts.details, [0, 0], TRACK_RADIUS, TOP_HEIGHT + PLAZA_LIFT, TRACK_COLOR)
  addDiscPad(parts.details, [0, 0], PITCH_RADIUS, TOP_HEIGHT + PLAZA_LIFT + 0.01, PITCH_COLOR)
  addGoal(parts.structure, -1)
  addGoal(parts.structure, 1)
}

export function addFortFurniture(parts: PocketParts, valleyAnglesDegrees: number[]) {
  addFlagPole(parts.structure, tipPoint(2, TIERS[2].tipRadius - 0.8))
  addTrees(parts, OAK_ANGLES_DEGREES.map((angle) => polar(OAK_RADIUS, angle)), 8200)
  valleyAnglesDegrees.forEach((angle) => addLampPost(parts.structure, polar(5.1, angle + LAMP_ANGLE_OFFSET_DEGREES)))
  BENCH_SPOTS.forEach(({ angleDegrees, headingDegrees }) => addBench(parts.structure, polar(6, angleDegrees), headingDegrees))
}
