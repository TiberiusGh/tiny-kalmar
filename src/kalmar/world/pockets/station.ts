import { Color } from 'three'
import { addDoor, addWindowRow } from '../../buildings/facade'
import { rectangleRing } from '../../buildings/orientedFrame'
import { hippedRoof, prism, pyramidRoof } from '../../buildings/primitives'
import type { TriangleSoup } from '../../buildings/triangleSoup'
import type { UnitPoint } from '../../sphericalGeometry'
import { addBench, addLampPost, addMeadowGrass, addPad, addTrees, frameAt, PLAZA_LIFT, SAND_LIFT } from '../decor'
import { addHouseRow } from '../houseRows'
import type { PocketKit, PocketParts } from '../pocketKit'

const BUILDING_CENTRE: UnitPoint = [0, -3]
const BUILDING_HALF_LENGTH = 5
const BUILDING_HALF_WIDTH = 1.4
const WALL_HEIGHT = 1.8
const PLATFORM_HEIGHT = 0.1
const CANOPY_HEIGHT = 2
const TRACK_ROWS = [2.4, 4.6]
const TRACK_START = -6.6
const TRACK_END = 11
const RAIL_OFFSET = 0.36
const SLEEPER_SPACING = 0.55
const TRAIN_TRACK = TRACK_ROWS[0]

const COLORS = {
  wall: new Color('#f1dfa2'),
  plinth: new Color('#cdbf9f'),
  roof: new Color('#4d7f6a'),
  clock: new Color('#fbf8ee'),
  clockHand: new Color('#2f3a44'),
  platform: new Color('#d3cdbd'),
  safetyLine: new Color('#f2c744'),
  canopyRoof: new Color('#f3efe2'),
  canopyEdge: new Color('#4d7f6a'),
  post: new Color('#f3efe2'),
  ballast: new Color('#b7ac97'),
  rail: new Color('#5b6068'),
  sleeper: new Color('#7a5a3c'),
  plaza: new Color('#eadcbd'),
  buffer: new Color('#c8353a'),
  trainBody: new Color('#c9353b'),
  trainSkirt: new Color('#3e434b'),
  trainRoof: new Color('#e9e4d8'),
  door: new Color('#5b3b2b'),
}

const WINDOWS = { bottomHeight: 0.6, width: 0.34, height: 0.7, spacing: 0.95 }
const TRAIN_WINDOWS = { bottomHeight: 0.62, width: 0.32, height: 0.3, spacing: 0.62 }
const CAR_CENTRES = [-5.1, -2.8, -0.5]
const CAR_HALF_LENGTH = 1.05
const CAR_HALF_WIDTH = 0.56

function addStationBuilding(parts: PocketParts) {
  const frame = frameAt(BUILDING_CENTRE, BUILDING_HALF_LENGTH, BUILDING_HALF_WIDTH)
  prism(parts.structure, frame, -0.3, 0.3, COLORS.plinth, COLORS.plinth)
  prism(parts.structure, frame, 0.3, WALL_HEIGHT, COLORS.wall, COLORS.wall)
  hippedRoof(parts.structure, frame, WALL_HEIGHT, 0.9, 0.15, COLORS.roof)
  const ring = rectangleRing(frame)
  addWindowRow(parts.details, ring[0], ring[1], WINDOWS, 5)
  addWindowRow(parts.details, ring[2], ring[3], WINDOWS)
  addDoor(parts.details, ring[0], ring[1], 0.5, 0.6, 0.95, COLORS.door)
}

function addClockTower(parts: PocketParts) {
  const tower = frameAt([0, -3.6], 0.95, 0.95)
  prism(parts.structure, tower, WALL_HEIGHT - 0.2, 3.5, COLORS.wall, COLORS.wall)
  pyramidRoof(parts.structure, rectangleRing(tower), 3.5, 1.3, 0.12, COLORS.roof)
  prism(parts.details, frameAt([0, -4.56], 0.36, 0.03), 2.4, 3.1, COLORS.clock, COLORS.clock)
  prism(parts.details, frameAt([0, -4.6], 0.03, 0.02), 2.75, 3.05, COLORS.clockHand, COLORS.clockHand)
  prism(parts.details, frameAt([0.1, -4.6], 0.1, 0.02), 2.72, 2.78, COLORS.clockHand, COLORS.clockHand)
}

function addPlatformAndCanopy(parts: PocketParts) {
  const platform = frameAt([0, 0.1], 5.8, 1.4)
  prism(parts.structure, platform, -0.2, PLATFORM_HEIGHT, COLORS.platform, COLORS.platform)
  addPad(parts.details, frameAt([0, 1.35], 5.7, 0.07), PLATFORM_HEIGHT + 0.005, COLORS.safetyLine)
  prism(parts.structure, frameAt([0, 0], 5.4, 1.5), CANOPY_HEIGHT, CANOPY_HEIGHT + 0.12, COLORS.canopyRoof, COLORS.canopyRoof)
  prism(parts.structure, frameAt([0, 1.5], 5.4, 0.03), CANOPY_HEIGHT - 0.2, CANOPY_HEIGHT + 0.12, COLORS.canopyEdge, COLORS.canopyEdge)
  for (const along of [-4.8, -1.6, 1.6, 4.8]) prism(parts.structure, frameAt([along, 1.1], 0.07, 0.07), PLATFORM_HEIGHT, CANOPY_HEIGHT, COLORS.post, COLORS.post)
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
  addPad(parts.details, frameAt([middle, 3.5], (TRACK_END - TRACK_START) / 2 + 0.5, 2.1), SAND_LIFT, COLORS.ballast)
  for (const trackY of TRACK_ROWS) {
    addTrack(parts.details, trackY)
    prism(parts.structure, frameAt([TRACK_START - 0.1, trackY], 0.2, 0.55), 0, 0.55, COLORS.buffer, COLORS.buffer)
  }
}

function addCar(parts: PocketParts, centreAlong: number) {
  const frame = frameAt([centreAlong, TRAIN_TRACK], CAR_HALF_LENGTH, CAR_HALF_WIDTH)
  prism(parts.structure, frame, 0.12, 0.38, COLORS.trainSkirt, COLORS.trainSkirt)
  prism(parts.structure, frame, 0.38, 1.2, COLORS.trainBody, COLORS.trainBody)
  hippedRoof(parts.structure, frame, 1.2, 0.22, 0.02, COLORS.trainRoof)
  const ring = rectangleRing(frame)
  addWindowRow(parts.details, ring[0], ring[1], TRAIN_WINDOWS)
  addWindowRow(parts.details, ring[2], ring[3], TRAIN_WINDOWS)
}

function addForecourt(parts: PocketParts) {
  addPad(parts.details, frameAt([0, -6.4], 6.4, 1.9), PLAZA_LIFT, COLORS.plaza)
  addBench(parts.structure, [-3.2, -5.2])
  addBench(parts.structure, [3.2, -5.2])
  for (const along of [-5.6, -1.9, 1.9, 5.6]) addLampPost(parts.structure, [along, -7.7])
}

function addStreetHouses(parts: PocketParts) {
  addHouseRow(parts, { start: [-10.4, -8.3], headingDegrees: 0, widths: [2.2, 1.8], depth: 1.6, levels: [3, 2], palette: 'pastel' })
  addHouseRow(parts, { start: [4, -11.9], headingDegrees: 180, widths: [2, 2.3, 1.7, 2.2, 1.9, 2.1], depth: 1.6, levels: [2, 3, 2, 2, 3, 2], palette: 'falu' })
}

function build(parts: PocketParts) {
  addStationBuilding(parts)
  addClockTower(parts)
  addPlatformAndCanopy(parts)
  addTracks(parts)
  CAR_CENTRES.forEach((centre) => addCar(parts, centre))
  addForecourt(parts)
  addStreetHouses(parts)
  addTrees(parts, [[8.5, -5.5], [-8.5, -5.4], [12, 0], [12.4, 7.5], [-8.8, 7.2]], 5100)
  addMeadowGrass(parts, frameAt([2, 9], 12, 4), 120, 5201)
}

export const station: PocketKit = { build, flatRadius: 12, waterBodies: [], places: {} }
