import { Color } from 'three'
import type { SeededRandom } from '../../world/seededRandom'
import type { OrientedFrame } from '../buildings/orientedFrame'
import { lathe, prism, surfacePoint } from '../buildings/primitives'
import { LAND_TOP_RADIUS } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import { surfaceDirection } from '../surfaceMapping'
import { treeGeometriesAtDirection } from '../ground/trees'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { CityBlock } from './cityLayout'
import type { CityChunkParts } from './cityParts'

const SIDEWALK_WIDTH = 0.25
const PAD_MAXIMUM_CELL = 1.9
const SIDEWALK_LIFT = 0.03
const PLAZA_LIFT = 0.04
const LAWN_LIFT = 0.05
const TREE_GROUND_LIFT = 0.05
const GRASS_BLADES_PER_PARK = 110
const GRASS_LIFT = 0.02
const PARK_TREE_COUNT = { minimum: 3, maximum: 5 }
const PARK_EDGE_INSET = 0.5
const PATH_HALF_WIDTH = 0.22
const FOUNTAIN_BASIN_RADIUS = 1
const FOUNTAIN_BASIN_HEIGHT = 0.35
const FOUNTAIN_SEGMENTS = 14
const TREE_SEED_STRIDE = 31

const COLORS = {
  sidewalk: new Color('#f0e8d4'),
  parkEdge: new Color('#7bb85a'),
  lawn: new Color('#98d070'),
  gravel: new Color('#f1e6c8'),
  plaza: new Color('#ecd7a8'),
  stone: new Color('#cfc7b4'),
  stoneDark: new Color('#a89f8c'),
  fountainWater: new Color('#8fd0e0'),
  benchSeat: new Color('#8a5a44'),
  benchFrame: new Color('#3f4a52'),
}

export function addGroundPad(soup: TriangleSoup, halfEast: number, halfNorth: number, lift: number, color: Color, centre: UnitPoint = [0, 0]) {
  const columns = Math.ceil((halfEast * 2) / PAD_MAXIMUM_CELL)
  const rows = Math.ceil((halfNorth * 2) / PAD_MAXIMUM_CELL)
  const cornerAt = (column: number, row: number) =>
    surfacePoint([centre[0] - halfEast + (column / columns) * halfEast * 2, centre[1] - halfNorth + (row / rows) * halfNorth * 2], lift)
  for (let column = 0; column < columns; column++) {
    for (let row = 0; row < rows; row++) {
      const [southWest, southEast, northEast, northWest] = [cornerAt(column, row), cornerAt(column + 1, row), cornerAt(column + 1, row + 1), cornerAt(column, row + 1)]
      soup.addOutwardTriangle(southWest, southEast, northEast, color)
      soup.addOutwardTriangle(southWest, northEast, northWest, color)
    }
  }
}

export function addSidewalkPad(parts: CityChunkParts, block: CityBlock) {
  addGroundPad(parts.details, block.halfEast + SIDEWALK_WIDTH, block.halfNorth + SIDEWALK_WIDTH, SIDEWALK_LIFT, COLORS.sidewalk)
}

export function addTree(parts: CityChunkParts, point: UnitPoint, seed: number) {
  parts.trees.push(treeGeometriesAtDirection(surfaceDirection(point), seed, LAND_TOP_RADIUS + TREE_GROUND_LIFT))
}

export function axisAlignedFrame(centre: UnitPoint, halfLength: number, halfWidth: number): OrientedFrame {
  return { centre, alongAxis: [1, 0], acrossAxis: [0, 1], halfLength, halfWidth }
}

function addBench(structure: TriangleSoup, centre: UnitPoint) {
  const [east, north] = centre
  prism(structure, axisAlignedFrame([east, north], 0.28, 0.1), 0.14, 0.2, COLORS.benchSeat, COLORS.benchSeat)
  prism(structure, axisAlignedFrame([east, north + 0.1], 0.28, 0.025), 0.2, 0.42, COLORS.benchSeat, COLORS.benchSeat)
  prism(structure, axisAlignedFrame([east - 0.22, north], 0.03, 0.08), 0, 0.14, COLORS.benchFrame, COLORS.benchFrame)
  prism(structure, axisAlignedFrame([east + 0.22, north], 0.03, 0.08), 0, 0.14, COLORS.benchFrame, COLORS.benchFrame)
}

function treePoints(block: CityBlock, random: SeededRandom): UnitPoint[] {
  const count = random.integer(PARK_TREE_COUNT.minimum, PARK_TREE_COUNT.maximum)
  const points: UnitPoint[] = []
  while (points.length < count) {
    const point: UnitPoint = [
      random.range(-block.halfEast + PARK_EDGE_INSET, block.halfEast - PARK_EDGE_INSET),
      random.range(-block.halfNorth + PARK_EDGE_INSET, block.halfNorth - PARK_EDGE_INSET),
    ]
    const isClearOfPaths = Math.abs(point[0]) > PATH_HALF_WIDTH * 2 && Math.abs(point[1]) > PATH_HALF_WIDTH * 2
    const isClearOfTrees = points.every((other) => Math.hypot(point[0] - other[0], point[1] - other[1]) > 1.1)
    if (isClearOfPaths && isClearOfTrees) points.push(point)
  }
  return points
}

function addParkGrass(parts: CityChunkParts, block: CityBlock, random: SeededRandom) {
  for (let blade = 0; blade < GRASS_BLADES_PER_PARK; blade++) {
    const up = surfaceDirection([random.range(-block.halfEast, block.halfEast), random.range(-block.halfNorth, block.halfNorth)])
    parts.grassRoots.push({ position: up.clone().multiplyScalar(LAND_TOP_RADIUS + GRASS_LIFT + LAWN_LIFT), up })
  }
}

export function addPark(parts: CityChunkParts, block: CityBlock, random: SeededRandom) {
  addGroundPad(parts.details, block.halfEast + SIDEWALK_WIDTH, block.halfNorth + SIDEWALK_WIDTH, SIDEWALK_LIFT, COLORS.parkEdge)
  addGroundPad(parts.details, block.halfEast - 0.1, block.halfNorth - 0.1, LAWN_LIFT, COLORS.lawn)
  addGroundPad(parts.details, block.halfEast - 0.1, PATH_HALF_WIDTH, LAWN_LIFT + 0.01, COLORS.gravel)
  addGroundPad(parts.details, PATH_HALF_WIDTH, block.halfNorth - 0.1, LAWN_LIFT + 0.01, COLORS.gravel)
  treePoints(block, random).forEach((point, index) => addTree(parts, point, block.cell.index * TREE_SEED_STRIDE + index))
  const benchSpots: UnitPoint[] = [
    [block.halfEast * 0.5, PATH_HALF_WIDTH + 0.15],
    [-PATH_HALF_WIDTH - 0.4, -block.halfNorth * 0.5],
  ]
  benchSpots.forEach((spot) => addBench(parts.structure, spot))
  addParkGrass(parts, block, random)
}

function addFountain(structure: TriangleSoup, details: TriangleSoup) {
  const centre: UnitPoint = [0, 0]
  const basin = [
    { radius: FOUNTAIN_BASIN_RADIUS, height: 0.04 },
    { radius: FOUNTAIN_BASIN_RADIUS, height: FOUNTAIN_BASIN_HEIGHT },
    { radius: FOUNTAIN_BASIN_RADIUS - 0.15, height: FOUNTAIN_BASIN_HEIGHT },
    { radius: FOUNTAIN_BASIN_RADIUS - 0.15, height: 0.1 },
  ]
  lathe(structure, centre, basin, FOUNTAIN_SEGMENTS, COLORS.stone)
  lathe(details, centre, [{ radius: FOUNTAIN_BASIN_RADIUS - 0.15, height: FOUNTAIN_BASIN_HEIGHT - 0.06 }, { radius: 0, height: FOUNTAIN_BASIN_HEIGHT - 0.06 }], FOUNTAIN_SEGMENTS, COLORS.fountainWater)
  const column = [
    { radius: 0.2, height: 0.1 },
    { radius: 0.2, height: 0.5 },
    { radius: 0.1, height: 0.62 },
    { radius: 0.1, height: 1.3 },
  ]
  lathe(structure, centre, column, 8, COLORS.stoneDark)
  const bowl = [
    { radius: 0.1, height: 1.3 },
    { radius: 0.42, height: 1.45 },
    { radius: 0.34, height: 1.52 },
    { radius: 0.06, height: 1.4 },
  ]
  lathe(structure, centre, bowl, 10, COLORS.stone)
}

export function addPlaza(parts: CityChunkParts, block: CityBlock) {
  addGroundPad(parts.details, block.halfEast + SIDEWALK_WIDTH, block.halfNorth + SIDEWALK_WIDTH, PLAZA_LIFT, COLORS.plaza)
}

export function addSquare(parts: CityChunkParts, block: CityBlock) {
  addPlaza(parts, block)
  addFountain(parts.structure, parts.details)
}
