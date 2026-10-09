import { Color } from 'three'
import { kalmarWorld } from '../worldData'
import { lineToUnits, type UnitPoint } from '../sphericalGeometry'
import { addWindowRow } from './facade'
import { addHouse } from './houses'
import { circleRing, orientedFrame, pointInFrame, rectangleRing, subFrame, type OrientedFrame } from './orientedFrame'
import { lathe, prism, pyramidRoof, type LatheStep } from './primitives'
import type { BuildingStyle } from './palette'
import type { TriangleSoup } from './triangleSoup'

interface FrameBox {
  centre: UnitPoint
  halfSize: UnitPoint
}

const WALL = new Color('#efe9da')
const PLINTH = new Color('#c9c0a8')
const WING_ROOF = new Color('#8c4636')
const COPPER = new Color('#6e9a86')
const WING_THICKNESS = 0.9
const WING_HEIGHT = 2.3
const OUTLINE_INSET = 0.1
const TOWER_RADIUS = 0.62
const TOWER_SEGMENTS = 12
const TOWER_BODY_HEIGHT = 3.2
const GATE_HALF_WIDTH = 0.5
const GATE_PIER_WIDTH = 0.4
const GATE_EXTRA_DEPTH = 0.12
const GATE_HEIGHT = 3.5
const GATE_PASSAGE_HEIGHT = 1.2
const GATE_ROOF_RISE = 1.1
const SINK_DEPTH = 0.3
const TOWER_SLIT_ROW = { bottomHeight: 1.6, width: 0.12, height: 0.34, spacing: 0.3 }

const TOWER_BODY_PROFILE: LatheStep[] = [
  { radius: TOWER_RADIUS, height: -SINK_DEPTH },
  { radius: TOWER_RADIUS, height: TOWER_BODY_HEIGHT - 0.2 },
  { radius: TOWER_RADIUS + 0.07, height: TOWER_BODY_HEIGHT - 0.15 },
  { radius: TOWER_RADIUS + 0.07, height: TOWER_BODY_HEIGHT },
  { radius: TOWER_RADIUS - 0.04, height: TOWER_BODY_HEIGHT },
]
const ONION_PROFILE: LatheStep[] = [
  { radius: 0.58, height: TOWER_BODY_HEIGHT },
  { radius: 0.7, height: TOWER_BODY_HEIGHT + 0.2 },
  { radius: 0.64, height: TOWER_BODY_HEIGHT + 0.45 },
  { radius: 0.42, height: TOWER_BODY_HEIGHT + 0.72 },
  { radius: 0.2, height: TOWER_BODY_HEIGHT + 1.0 },
  { radius: 0.08, height: TOWER_BODY_HEIGHT + 1.3 },
  { radius: 0, height: TOWER_BODY_HEIGHT + 1.75 },
]

function nearestBridgePoint(from: UnitPoint) {
  const bridgePoints = kalmarWorld.roads.filter((road) => road.bridge).flatMap((road) => lineToUnits(road.points))
  return bridgePoints.reduce((nearest, point) =>
    Math.hypot(point[0] - from[0], point[1] - from[1]) < Math.hypot(nearest[0] - from[0], nearest[1] - from[1]) ? point : nearest,
  )
}

function wingBoxes(halfLength: number, halfWidth: number): FrameBox[] {
  const halfThickness = WING_THICKNESS / 2
  return [
    { centre: [0, -(halfWidth - halfThickness)], halfSize: [halfLength, halfThickness] },
    { centre: [0, halfWidth - halfThickness], halfSize: [halfLength, halfThickness] },
    { centre: [-(halfLength - halfThickness), 0], halfSize: [halfThickness, halfWidth - WING_THICKNESS] },
    { centre: [halfLength - halfThickness, 0], halfSize: [halfThickness, halfWidth - WING_THICKNESS] },
  ]
}

function entranceWingIndex(frame: OrientedFrame) {
  const [along, across] = pointInFrame(frame, nearestBridgePoint(frame.centre))
  const alongRatio = Math.abs(along) / frame.halfLength
  const acrossRatio = Math.abs(across) / frame.halfWidth
  if (alongRatio > acrossRatio) return along > 0 ? 3 : 2
  return across > 0 ? 1 : 0
}

function longAxisIndex(box: FrameBox) {
  return box.halfSize[0] >= box.halfSize[1] ? 0 : 1
}

function wingHalvesAroundGate(box: FrameBox): FrameBox[] {
  const longIndex = longAxisIndex(box)
  const halfPart = (box.halfSize[longIndex] - GATE_HALF_WIDTH) / 2
  const offset = (box.halfSize[longIndex] + GATE_HALF_WIDTH) / 2
  return [-1, 1].map((sign) => {
    const centre: UnitPoint = [...box.centre]
    const halfSize: UnitPoint = [...box.halfSize]
    centre[longIndex] += sign * offset
    halfSize[longIndex] = halfPart
    return { centre, halfSize }
  })
}

function gateBox(box: FrameBox, longIndex: number, extentAlong: number): FrameBox {
  const halfSize: UnitPoint = [...box.halfSize]
  halfSize[longIndex] = extentAlong
  halfSize[1 - longIndex] += GATE_EXTRA_DEPTH
  return { centre: box.centre, halfSize }
}

function addWing(structure: TriangleSoup, details: TriangleSoup, frame: OrientedFrame, box: FrameBox, seed: number) {
  const style: BuildingStyle = { facade: WALL, plinth: PLINTH, roof: WING_ROOF, wallHeight: WING_HEIGHT, seed }
  addHouse(structure, details, rectangleRing(subFrame(frame, box.centre, box.halfSize)), style, { hasChimney: false, hasDoor: false })
}

function addGatehouse(structure: TriangleSoup, frame: OrientedFrame, wing: FrameBox) {
  const longIndex = longAxisIndex(wing)
  const whole = gateBox(wing, longIndex, GATE_HALF_WIDTH + GATE_PIER_WIDTH)
  for (const sign of [-1, 1]) {
    const pier = gateBox(wing, longIndex, GATE_PIER_WIDTH / 2)
    pier.centre = [...wing.centre]
    pier.centre[longIndex] += sign * (GATE_HALF_WIDTH + GATE_PIER_WIDTH / 2)
    const pierFrame = subFrame(frame, pier.centre, pier.halfSize)
    prism(structure, pierFrame, -SINK_DEPTH, GATE_HEIGHT, WALL, WALL)
  }
  const lintelFrame = subFrame(frame, whole.centre, whole.halfSize)
  prism(structure, lintelFrame, GATE_PASSAGE_HEIGHT, GATE_HEIGHT, WALL, WALL, true)
  pyramidRoof(structure, rectangleRing(lintelFrame), GATE_HEIGHT, GATE_ROOF_RISE, 0.1, COPPER)
  lathe(structure, lintelFrame.centre, [{ radius: 0.07, height: GATE_HEIGHT + GATE_ROOF_RISE - 0.1 }, { radius: 0, height: GATE_HEIGHT + GATE_ROOF_RISE + 0.6 }], 6, COPPER)
}

function addCornerTower(structure: TriangleSoup, details: TriangleSoup, frame: OrientedFrame, along: number, across: number) {
  const centre = subFrame(frame, [along, across], [0, 0]).centre
  lathe(structure, centre, TOWER_BODY_PROFILE, TOWER_SEGMENTS, WALL)
  lathe(structure, centre, ONION_PROFILE, TOWER_SEGMENTS, COPPER)
  const ring = circleRing(centre, TOWER_RADIUS, TOWER_SEGMENTS, 0)
  for (let edge = 0; edge < TOWER_SEGMENTS; edge += 3) addWindowRow(details, ring[edge], ring[(edge + 1) % TOWER_SEGMENTS], TOWER_SLIT_ROW)
}

export function addCastle(structure: TriangleSoup, details: TriangleSoup, outline: UnitPoint[]) {
  const outlineFrame = orientedFrame(outline)
  const frame = { ...outlineFrame, halfLength: outlineFrame.halfLength - OUTLINE_INSET, halfWidth: outlineFrame.halfWidth - OUTLINE_INSET }
  const wings = wingBoxes(frame.halfLength, frame.halfWidth)
  const entranceIndex = entranceWingIndex(frame)
  wings.forEach((wing, index) => {
    if (index !== entranceIndex) return addWing(structure, details, frame, wing, index)
    wingHalvesAroundGate(wing).forEach((half, halfIndex) => addWing(structure, details, frame, half, index * 2 + halfIndex))
    addGatehouse(structure, frame, wing)
  })
  const towerAlong = frame.halfLength - WING_THICKNESS / 2
  const towerAcross = frame.halfWidth - WING_THICKNESS / 2
  for (const alongSign of [-1, 1]) {
    for (const acrossSign of [-1, 1]) addCornerTower(structure, details, frame, alongSign * towerAlong, acrossSign * towerAcross)
  }
}
