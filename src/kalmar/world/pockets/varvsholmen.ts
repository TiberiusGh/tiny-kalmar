import { asEntity } from '../sceneEntities'
import { Color } from 'three'
import { buildingFootprints } from '../../buildings/footprints'
import { rectangleRing } from '../../buildings/orientedFrame'
import { prism } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { addDiscPad, addLampPost, addMeadowGrass, addPad, addTrees, frameAt, PLAZA_LIFT } from '../decor'
import { addBoat, addCrates, addJetty, addLane, SEA_LEVEL_HEIGHT } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'

const ARC_RADIUS = 4
const ARC_ANGLES_DEGREES = [135, 105, 75]
const BLOCK_HALF_LENGTH = 1.1
const BLOCK_HALF_WIDTH = 0.8
const BLOCK_HEIGHT = 2.1
const TOWER_CENTRE: UnitPoint = [2.9, 2.9]
const TOWER_RADIUS = 0.8
const TOWER_HEIGHT = 2.7
const CREAM = new Color('#e6dabb')
const DEEP_BLUE = new Color('#2d4a8c')
const TEAL = new Color('#2f7f86')
const DISC_ROOF = new Color('#7d858c')
const QUAY_STONE = new Color('#b9b3a5')
const MOORING_POST = new Color('#2f7fd0')
const BUOY = new Color('#c8302f')
const MAST = new Color('#e8e8e4')

const LANES: UnitPoint[][] = [
  [
    [-4.7, 2.8],
    [-2.4, 1.2],
    [0, 0],
  ],
  [
    [-1.2, -5.4],
    [-0.8, -2.8],
    [0, 0],
  ],
  [
    [4.7, -2.9],
    [2.4, -1.4],
    [0, 0],
  ],
]

const MARINA_BOATS: { point: UnitPoint; heading: number; length: number }[] = [
  { point: [-3.7, -2.6], heading: 90, length: 1.2 },
  { point: [-4.3, -1.1], heading: 80, length: 1.1 },
]
const MARINA_BUOYS: UnitPoint[] = [
  [-4.6, -3.2],
  [-3.4, -0.9],
]
const MOORING_POSTS: { point: UnitPoint; footHeight: number }[] = [
  { point: [-2.6, -3.1], footHeight: -0.18 },
  { point: [-2.6, -1.9], footHeight: -0.25 },
]

function arcPoint(angleDegrees: number): UnitPoint {
  const angle = (angleDegrees * Math.PI) / 180
  return [Math.cos(angle) * ARC_RADIUS, Math.sin(angle) * ARC_RADIUS]
}

function addTealWindowBands(parts: PocketParts, centre: UnitPoint, headingDegrees: number) {
  for (const level of [0, 1, 2]) {
    const bottom = 0.35 + level * 0.65
    for (const side of [-1, 1]) {
      const frame = frameAt(centre, BLOCK_HALF_LENGTH - 0.1, BLOCK_HALF_WIDTH + 0.015, headingDegrees)
      const [southWest, southEast, northEast, northWest] = rectangleRing(frame)
      const [from, to] = side < 0 ? [southWest, southEast] : [northWest, northEast]
      const midpoint: UnitPoint = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]
      prism(parts.details, frameAt(midpoint, BLOCK_HALF_LENGTH - 0.15, 0.015, headingDegrees), bottom, bottom + 0.38, TEAL, TEAL)
    }
  }
}

function addScienceParkBlock(parts: PocketParts, angleDegrees: number, wall: Color) {
  const centre = arcPoint(angleDegrees)
  const headingDegrees = angleDegrees + 90
  const frame = frameAt(centre, BLOCK_HALF_LENGTH, BLOCK_HALF_WIDTH, headingDegrees)
  prism(parts.structure, frame, -0.2, BLOCK_HEIGHT, wall, DISC_ROOF)
  if (wall === CREAM) addTealWindowBands(parts, centre, headingDegrees)
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
}

function addCornerTower(parts: PocketParts) {
  const frame = frameAt(TOWER_CENTRE, TOWER_RADIUS, TOWER_RADIUS, 45)
  prism(parts.structure, frame, -0.2, TOWER_HEIGHT, CREAM, CREAM)
  prism(parts.structure, frameAt(TOWER_CENTRE, TOWER_RADIUS + 0.35, TOWER_RADIUS + 0.35, 45), TOWER_HEIGHT, TOWER_HEIGHT + 0.12, DISC_ROOF, DISC_ROOF)
  parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
}

function addMarinaBoat(parts: PocketParts, boat: (typeof MARINA_BOATS)[number], hasMast: boolean) {
  asEntity('boat', () => {
    addBoat(parts.structure, boat.point, boat.heading, boat.length)
    if (!hasMast) return
    prism(parts.structure, frameAt(boat.point, 0.04, 0.04), SEA_LEVEL_HEIGHT, SEA_LEVEL_HEIGHT + 2, MAST, MAST)
  })
}

function addMarina(parts: PocketParts) {
  addJetty(parts.structure, [-2.1, -2.5], [-3.1, -2.5], 0.35)
  MARINA_BOATS.forEach((boat, index) => addMarinaBoat(parts, boat, index === 0))
  MOORING_POSTS.forEach((post) =>
    asEntity('mooringPost', () => prism(parts.structure, frameAt(post.point, 0.08, 0.08), post.footHeight, 0.5, MOORING_POST, MOORING_POST)),
  )
  MARINA_BUOYS.forEach((buoy) =>
    asEntity('buoy', () => prism(parts.structure, frameAt(buoy, 0.1, 0.1), SEA_LEVEL_HEIGHT - 0.2, SEA_LEVEL_HEIGHT + 0.3, BUOY, BUOY)),
  )
}

function addQuayYard(parts: PocketParts) {
  addPad(parts.details, frameAt([3.4, -4.6], 2, 0.9), PLAZA_LIFT, QUAY_STONE)
  addCrates(parts.structure, [2.4, -4.2])
  addLampPost(parts.structure, [1.6, -3.4])
  addLampPost(parts.structure, [-3.2, 4.5])
}

function build(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, 0.7, 'flagstone'))
  addDiscPad(parts.details, [0, 0], 1.6, PLAZA_LIFT, QUAY_STONE)
  asEntity('building', () => {
    ARC_ANGLES_DEGREES.forEach((angleDegrees) => addScienceParkBlock(parts, angleDegrees, angleDegrees === 135 ? DEEP_BLUE : CREAM))
    addCornerTower(parts)
  })
  addMarina(parts)
  addQuayYard(parts)
  addTrees(
    parts,
    [
      [5.4, 0.2],
      [4.4, 1.2],
      [5.6, 1.6],
      [-0.6, 5.8],
    ],
    8800,
  )
  addMeadowGrass(parts, frameAt([5, 0.6], 0.8, 0.8), 20, 8801)
}

export const varvsholmen: PocketKit = {
  build,
  flatRadius: 6.5,
  waterBodies: [
    {
      points: [
        [-3.9, -2.4],
        [-4.2, -0.6],
      ],
      radii: [1.5, 1.1],
    },
  ],
  places: {},
  walkRoutes: LANES,
}
