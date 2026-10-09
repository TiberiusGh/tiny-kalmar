import type { SeededRandom } from '../../world/seededRandom'
import { buildingFootprints } from '../buildings/footprints'
import { addHouse } from '../buildings/houses'
import type { UnitPoint } from '../sphericalGeometry'
import { addTree } from './cityDecor'
import type { CityBlock } from './cityLayout'
import type { CityChunkParts } from './cityParts'
import { houseStyleRow } from './cityStyles'

interface HouseRow {
  streetFacing: UnitPoint
  start: UnitPoint
  alongAxis: UnitPoint
  inwardAxis: UnitPoint
  length: number
  depth: number
}

const HOUSE_DEPTH_RANGE = { minimum: 1.45, maximum: 1.7 }
const HOUSE_WIDTH_RANGE = { minimum: 1, maximum: 2.4 }
const WIDTH_VARIATION = { minimum: 0.75, maximum: 1.25 }
const MAXIMUM_HOUSES_PER_ROW = 6
const MINIMUM_HOUSE_WIDTH = 0.9
const CORNER_DEPTH_MARGIN = 0.15
const COURTYARD_CHANCE = 0.25
const CHIMNEY_CHANCE = 0.35
const COURTYARD_TREE_SEED = 5000

function rowDepth(acrossHalfSize: number, random: SeededRandom) {
  return Math.min(random.range(HOUSE_DEPTH_RANGE.minimum, HOUSE_DEPTH_RANGE.maximum), acrossHalfSize - CORNER_DEPTH_MARGIN)
}

function houseRows(block: CityBlock, hasCourtyard: boolean, random: SeededRandom): HouseRow[] {
  const { halfEast, halfNorth } = block
  const southDepth = rowDepth(halfNorth, random)
  const northDepth = rowDepth(halfNorth, random)
  const westDepth = rowDepth(halfEast, random)
  const eastDepth = rowDepth(halfEast, random)
  const sideLength = halfNorth * 2 - southDepth - northDepth
  const rows: HouseRow[] = [
    { streetFacing: [0, -1], start: [-halfEast, -halfNorth], alongAxis: [1, 0], inwardAxis: [0, 1], length: halfEast * 2, depth: southDepth },
    { streetFacing: [0, 1], start: [halfEast, halfNorth], alongAxis: [-1, 0], inwardAxis: [0, -1], length: halfEast * 2, depth: northDepth },
    { streetFacing: [1, 0], start: [halfEast, -halfNorth + southDepth], alongAxis: [0, 1], inwardAxis: [-1, 0], length: sideLength, depth: eastDepth },
  ]
  if (!hasCourtyard) rows.push({ streetFacing: [-1, 0], start: [-halfEast, halfNorth - northDepth], alongAxis: [0, -1], inwardAxis: [1, 0], length: sideLength, depth: westDepth })
  return rows
}

function houseWidths(length: number, random: SeededRandom) {
  if (length < MINIMUM_HOUSE_WIDTH) return []
  const count = Math.min(MAXIMUM_HOUSES_PER_ROW, Math.max(1, Math.floor(length / random.range(HOUSE_WIDTH_RANGE.minimum, HOUSE_WIDTH_RANGE.maximum))))
  const weights = Array.from({ length: count }, () => random.range(WIDTH_VARIATION.minimum, WIDTH_VARIATION.maximum))
  const totalWeight = weights.reduce((total, weight) => total + weight, 0)
  return weights.map((weight) => (length * weight) / totalWeight)
}

function along(row: HouseRow, distance: number, inward: number): UnitPoint {
  return [row.start[0] + row.alongAxis[0] * distance + row.inwardAxis[0] * inward, row.start[1] + row.alongAxis[1] * distance + row.inwardAxis[1] * inward]
}

function houseOutline(row: HouseRow, from: number, to: number): UnitPoint[] {
  return [along(row, from, 0), along(row, to, 0), along(row, to, row.depth), along(row, from, row.depth)]
}

function addRow(parts: CityChunkParts, block: CityBlock, row: HouseRow, random: SeededRandom) {
  const widths = houseWidths(row.length, random)
  const styles = houseStyleRow(widths.length, block.district, random)
  let from = 0
  widths.forEach((width, index) => {
    const outline = houseOutline(row, from, from + width)
    from += width
    addHouse(parts.structure, parts.details, outline, styles[index], {
      hasChimney: random.next() < CHIMNEY_CHANCE,
      hasDoor: true,
      roofShape: 'gable',
      streetFacing: row.streetFacing,
    })
    parts.footprints.push(...buildingFootprints(outline))
  })
}

export function addHouseBlock(parts: CityChunkParts, block: CityBlock, random: SeededRandom) {
  const hasCourtyard = random.next() < COURTYARD_CHANCE
  houseRows(block, hasCourtyard, random).forEach((row) => addRow(parts, block, row, random))
  if (hasCourtyard) addTree(parts, [-block.halfEast + 0.7, 0], block.cell.index + COURTYARD_TREE_SEED)
}
