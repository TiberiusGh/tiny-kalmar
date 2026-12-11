import { asEntity } from '../sceneEntities'
import { recordPavedArea } from '../pavedAreas'
import { Color } from 'three'
import { addDoor, addWindowRow, slotCount } from '../../buildings/facade'
import { buildingFootprints } from '../../buildings/footprints'
import { rectangleRing, subFrame, type OrientedFrame } from '../../buildings/orientedFrame'
import { hippedRoof, prism, pyramidRoof, surfacePoint } from '../../buildings/primitives'
import type { TriangleSoup } from '../../buildings/triangleSoup'
import type { UnitPoint } from '../../sphericalGeometry'
import { addPad, frameAt, SAND_LIFT } from '../decor'
import { addBin } from '../furniture'
import { addTrainCar, type CabSide } from '../trains'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addStationNeighbourhood } from './station/neighbourhood'

const BUILDING_CENTRE: UnitPoint = [0, -3]
const BUILDING_HALF_LENGTH = 5
const BUILDING_HALF_WIDTH = 1.4
const WALL_HEIGHT = 1.8
const PLATFORM_HEIGHT = 0.1
const CANOPY_HEIGHT = 2
const TRACK_ROWS = [2.4, 4.6]
const TRACK_START = -6.6
const TRACK_END = 10.2
const RAIL_OFFSET = 0.36
const SLEEPER_SPACING = 0.55
const TRAIN_TRACK = TRACK_ROWS[0]
const MANSARD_OVERHANG = 0.06
const MANSARD_INSET = 0.35
const MANSARD_LOWER_RISE = 0.85
const MANSARD_UPPER_RISE = 0.3

const COLORS = {
  wall: new Color('#e6d9a8'),
  plinth: new Color('#b8a98a'),
  roof: new Color('#6a4b45'),
  mansard: new Color('#353a4a'),
  mansardTop: new Color('#40455a'),
  copperRoof: new Color('#a6b6af'),
  awning: new Color('#2f6fb3'),
  clock: new Color('#fbf8ee'),
  clockHand: new Color('#2f3a44'),
  platform: new Color('#d3cdbd'),
  safetyLine: new Color('#f2c744'),
  canopyRoof: new Color('#f3efe2'),
  canopyEdge: new Color('#6a4b45'),
  post: new Color('#f3efe2'),
  ballast: new Color('#b7ac97'),
  rail: new Color('#5b6068'),
  sleeper: new Color('#7a5a3c'),
  buffer: new Color('#c8353a'),
  door: new Color('#5b3b2b'),
  trim: new Color('#f1ece0'),
  signBoard: new Color('#2f5f9e'),
}

export const STATION_FACADE = {
  windowRow: { bottomHeight: 0.55, width: 0.34, height: 0.65, spacing: 0.9 },
  awning: { bottom: 1.3, top: 1.38 },
  sign: { bottom: 1.3, top: 1.6 },
  upperTrimBottom: WALL_HEIGHT - 0.12,
}
const TRAIN_CARS: { centre: number; cabSide: CabSide; hasPantograph: boolean }[] = [
  { centre: 6.2, cabSide: -1, hasPantograph: true },
  { centre: 8.5, cabSide: 1, hasPantograph: false },
]

const DOOR_FRACTION = 0.5
const DOOR = { width: 0.6, height: 0.95 }

export function stationDoorLayout() {
  const [start, end] = rectangleRing(frameAt(BUILDING_CENTRE, BUILDING_HALF_LENGTH, BUILDING_HALF_WIDTH))
  const slots = slotCount(start, end, STATION_FACADE.windowRow.spacing)
  return { wallLength: BUILDING_HALF_LENGTH * 2, slots, doorSlot: Math.floor(slots / 2), doorFraction: DOOR_FRACTION, door: DOOR }
}

function addStationBuilding(parts: PocketParts) {
  asEntity('building', () => {
    const frame = frameAt(BUILDING_CENTRE, BUILDING_HALF_LENGTH, BUILDING_HALF_WIDTH)
    prism(parts.structure, frame, -0.3, 0.3, COLORS.plinth, COLORS.plinth)
    prism(parts.structure, frame, 0.3, WALL_HEIGHT, COLORS.wall, COLORS.wall)
    addStationRoofs(parts)
    const ring = rectangleRing(frame)
    addWindowRow(parts.details, ring[0], ring[1], STATION_FACADE.windowRow, stationDoorLayout().doorSlot)
    addWindowRow(parts.details, ring[2], ring[3], STATION_FACADE.windowRow)
    addDoor(parts.details, ring[0], ring[1], DOOR_FRACTION, DOOR.width, DOOR.height, COLORS.door)
    prism(parts.structure, frameAt(BUILDING_CENTRE, BUILDING_HALF_LENGTH + 0.08, BUILDING_HALF_WIDTH + 0.08), 0.3, 0.42, COLORS.trim, COLORS.trim)
    prism(
      parts.structure,
      frameAt(BUILDING_CENTRE, BUILDING_HALF_LENGTH + 0.08, BUILDING_HALF_WIDTH + 0.08),
      STATION_FACADE.upperTrimBottom,
      WALL_HEIGHT,
      COLORS.trim,
      COLORS.trim,
    )
    parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
    addStationSign(parts)
    addAwnings(parts)
  })
}

function addStationRoofs(parts: PocketParts) {
  for (const side of [-1, 1]) {
    hippedRoof(
      parts.painted,
      frameAt([BUILDING_CENTRE[0] + side * 3.35, BUILDING_CENTRE[1]], 1.65, BUILDING_HALF_WIDTH),
      WALL_HEIGHT,
      0.6,
      0.1,
      COLORS.copperRoof,
    )
  }
  const centralFrame = frameAt(BUILDING_CENTRE, 1.7, BUILDING_HALF_WIDTH)
  prism(parts.structure, centralFrame, WALL_HEIGHT, WALL_HEIGHT + 0.7, COLORS.wall, COLORS.wall)
  prism(parts.structure, frameAt(BUILDING_CENTRE, 1.78, BUILDING_HALF_WIDTH + 0.08), WALL_HEIGHT + 0.6, WALL_HEIGHT + 0.7, COLORS.trim, COLORS.trim)
  addMansard(parts.painted, centralFrame, WALL_HEIGHT + 0.7)
  for (const along of [-0.8, 0.8]) addDormer(parts, along)
  prism(
    parts.details,
    frameAt([0, BUILDING_CENTRE[1] - BUILDING_HALF_WIDTH - 0.02], 0.3, 0.02),
    WALL_HEIGHT + 0.1,
    WALL_HEIGHT + 0.6,
    COLORS.clock,
    COLORS.clock,
  )
  addFacadeClockHands(parts)
}

function addFacadeClockHands(parts: PocketParts) {
  const faceNorth = BUILDING_CENTRE[1] - BUILDING_HALF_WIDTH - 0.05
  prism(parts.details, frameAt([0, faceNorth], 0.022, 0.012), WALL_HEIGHT + 0.33, WALL_HEIGHT + 0.53, COLORS.clockHand, COLORS.clockHand)
  prism(parts.details, frameAt([0.06, faceNorth], 0.08, 0.012), WALL_HEIGHT + 0.31, WALL_HEIGHT + 0.36, COLORS.clockHand, COLORS.clockHand)
}

function addMansard(soup: TriangleSoup, frame: OrientedFrame, eaveHeight: number) {
  const lower = rectangleRing(subFrame(frame, [0, 0], [frame.halfLength + MANSARD_OVERHANG, frame.halfWidth + MANSARD_OVERHANG]))
  const upperFrame = subFrame(frame, [0, 0], [frame.halfLength - MANSARD_INSET, frame.halfWidth - MANSARD_INSET])
  const upper = rectangleRing(upperFrame)
  const breakHeight = eaveHeight + MANSARD_LOWER_RISE
  lower.forEach((corner, index) => {
    const next = (index + 1) % lower.length
    soup.addOutwardTriangle(surfacePoint(corner, eaveHeight), surfacePoint(lower[next], eaveHeight), surfacePoint(upper[next], breakHeight), COLORS.mansard)
    soup.addOutwardTriangle(surfacePoint(corner, eaveHeight), surfacePoint(upper[next], breakHeight), surfacePoint(upper[index], breakHeight), COLORS.mansard)
  })
  hippedRoof(soup, upperFrame, breakHeight, MANSARD_UPPER_RISE, 0.04, COLORS.mansardTop)
}

function addDormer(parts: PocketParts, along: number) {
  const dormer = frameAt([along, BUILDING_CENTRE[1] - BUILDING_HALF_WIDTH + 0.2], 0.22, 0.2)
  prism(parts.painted, dormer, WALL_HEIGHT + 0.7, WALL_HEIGHT + 1.25, COLORS.trim, COLORS.trim)
  prism(
    parts.details,
    frameAt([along, BUILDING_CENTRE[1] - BUILDING_HALF_WIDTH - 0.005], 0.12, 0.01),
    WALL_HEIGHT + 0.8,
    WALL_HEIGHT + 1.15,
    COLORS.clockHand,
    COLORS.clockHand,
  )
  pyramidRoof(parts.painted, rectangleRing(dormer), WALL_HEIGHT + 1.25, 0.2, 0.04, COLORS.mansard)
}

function addAwnings(parts: PocketParts) {
  for (const along of [-3.4, 3.4]) {
    prism(
      parts.details,
      frameAt([along, BUILDING_CENTRE[1] - BUILDING_HALF_WIDTH - 0.12], 1.4, 0.12),
      STATION_FACADE.awning.bottom,
      STATION_FACADE.awning.top,
      COLORS.awning,
      COLORS.awning,
    )
  }
}

function addStationSign(parts: PocketParts) {
  const board = frameAt([2.6, -1.56], 1, 0.03)
  const { bottom, top } = STATION_FACADE.sign
  prism(parts.structure, board, bottom, top, COLORS.signBoard, COLORS.signBoard)
  prism(parts.details, frameAt([2.6, -1.52], 0.8, 0.01), bottom + 0.08, top - 0.13, COLORS.clock, COLORS.clock)
}

function addClockTower(parts: PocketParts) {
  const tower = frameAt([-5.9, -3], 0.95, 0.95)
  prism(parts.structure, tower, -0.3, 3.5, COLORS.wall, COLORS.wall)
  pyramidRoof(parts.painted, rectangleRing(tower), 3.5, 1.3, 0.04, COLORS.mansard)
  prism(parts.details, frameAt([-5.9, -3.99], 0.36, 0.03), 2.4, 3.1, COLORS.clock, COLORS.clock)
  prism(parts.details, frameAt([-5.9, -4.02], 0.03, 0.02), 2.75, 3.05, COLORS.clockHand, COLORS.clockHand)
  prism(parts.details, frameAt([-5.8, -4.02], 0.1, 0.02), 2.72, 2.78, COLORS.clockHand, COLORS.clockHand)
}

function addPlatformAndCanopy(parts: PocketParts) {
  const platform = frameAt([0, 0.1], 5.8, 1.4)
  addPad(parts.details, frameAt([0, 1.35], 5.7, 0.07), PLATFORM_HEIGHT + 0.005, COLORS.safetyLine)
  prism(parts.structure, platform, -0.2, PLATFORM_HEIGHT, COLORS.platform, COLORS.platform)
  prism(parts.painted, frameAt([0, 0], 5.4, 1.5), CANOPY_HEIGHT, CANOPY_HEIGHT + 0.12, COLORS.canopyRoof, COLORS.canopyRoof)
  prism(parts.structure, frameAt([0, 1.5], 5.4, 0.03), CANOPY_HEIGHT - 0.2, CANOPY_HEIGHT + 0.12, COLORS.canopyEdge, COLORS.canopyEdge)
  for (const along of [-5.3, -1.6, 1.6, 5.3])
    prism(parts.structure, frameAt([along, 1.42], 0.07, 0.07), PLATFORM_HEIGHT, CANOPY_HEIGHT, COLORS.post, COLORS.post)
}

function addPlatformBins(parts: PocketParts) {
  for (const point of [
    [-3.8, 0],
    [4.5, 1.35],
  ] as UnitPoint[])
    addBin(parts.structure, point)
}

function addTrack(soup: TriangleSoup, trackY: number) {
  const length = TRACK_END - TRACK_START
  const middle = (TRACK_END + TRACK_START) / 2
  for (const side of [-1, 1]) prism(soup, frameAt([middle, trackY + side * RAIL_OFFSET], length / 2, 0.045), 0.04, 0.14, COLORS.rail, COLORS.rail)
  for (let along = TRACK_START + 0.3; along < TRACK_END; along += SLEEPER_SPACING) {
    prism(soup, frameAt([along, trackY], 0.09, 0.55), 0.03, 0.08, COLORS.sleeper, COLORS.sleeper)
  }
}

function addTracks(parts: PocketParts) {
  const middle = (TRACK_END + TRACK_START) / 2
  const trackBed = frameAt([middle, 3.5], (TRACK_END - TRACK_START) / 2 + 0.5, 2.1)
  addPad(parts.details, trackBed, SAND_LIFT, COLORS.ballast)
  recordPavedArea({ shape: 'frame', frame: trackBed })
  for (const trackY of TRACK_ROWS) {
    addTrack(parts.details, trackY)
    asEntity('bufferStop', () => prism(parts.structure, frameAt([TRACK_START - 0.1, trackY], 0.2, 0.55), 0, 0.55, COLORS.buffer, COLORS.buffer))
  }
}

function addTrain(parts: PocketParts) {
  TRAIN_CARS.forEach(({ centre, cabSide, hasPantograph }) => addTrainCar(parts.painted, [centre, TRAIN_TRACK], 0, cabSide, hasPantograph))
}

function build(parts: PocketParts) {
  asEntity('building', () => {
    addStationBuilding(parts)
    addClockTower(parts)
  })
  asEntity('platform', () => {
    addPlatformAndCanopy(parts)
    addPlatformBins(parts)
  })
  addTracks(parts)
  addTrain(parts)
  addStationNeighbourhood(parts)
}

const WALK_ROUTES: UnitPoint[][] = [
  [
    [5.3, 6.7],
    [3.4, 5.6],
    [3.4, 1.2],
    [1.5, 0.3],
    [0, 0],
  ],
  [
    [-4.2, 7.4],
    [-3.4, 5.6],
    [-3.4, 1],
    [-2, 0.4],
    [0, 0],
  ],
  [
    [2.3, -8.2],
    [2.3, -5.6],
    [6.4, -5],
    [6.4, -0.3],
    [5, 0],
    [0, 0],
  ],
]

export const station: PocketKit = { build, flatRadius: 10, waterBodies: [], places: {}, walkRoutes: WALK_ROUTES }
