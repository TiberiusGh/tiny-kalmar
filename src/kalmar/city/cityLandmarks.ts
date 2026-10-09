import { Color } from 'three'
import type { SeededRandom } from '../../world/seededRandom'
import { addHouse } from '../buildings/houses'
import { rectangleRing } from '../buildings/orientedFrame'
import { lathe, prism, pyramidRoof, surfacePoint } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { addPlaza, axisAlignedFrame } from './cityDecor'
import type { CityBlock } from './cityLayout'
import type { CityChunkParts } from './cityParts'
import { civicStyle } from './cityStyles'

const TOWER_WALL_COLOR = new Color('#f2ecdc')
const TOWER_TRIM_COLOR = new Color('#d8cfb8')
const SPIRE_COLOR = new Color('#4f8f7a')
const STEEL_COLOR = new Color('#8f9aa3')
const TANK_COLOR = new Color('#d9d4c4')
const TANK_ROOF_COLOR = new Color('#b5503c')
const MILL_WALL_COLOR = new Color('#f1ead8')
const MILL_CAP_COLOR = new Color('#8a3b32')
const SAIL_COLOR = new Color('#d9c9a0')
const SAIL_FRAME_COLOR = new Color('#7a5a3c')
const NAVE_ROOF_COLOR = '#b5503c'
const NAVE_WALL_HEIGHT = 1.5
const SAIL_COUNT = 4
const SAIL_LENGTH = 2.3
const SAIL_HALF_WIDTH = 0.16
const SAIL_HUB_HEIGHT = 3.3

export function addChurch(parts: CityChunkParts, block: CityBlock, random: SeededRandom) {
  addPlaza(parts, block)
  const naveHalfLength = 1.25
  const towerHalfSize = 0.55
  const naveCentre = Math.min(block.halfEast - naveHalfLength - 0.2, 0.9)
  const naveOutline: UnitPoint[] = [
    [naveCentre - naveHalfLength, -0.75],
    [naveCentre + naveHalfLength, -0.75],
    [naveCentre + naveHalfLength, 0.75],
    [naveCentre - naveHalfLength, 0.75],
  ]
  addHouse(parts.structure, parts.details, naveOutline, civicStyle(NAVE_ROOF_COLOR, random, NAVE_WALL_HEIGHT), { hasChimney: false, hasDoor: true, roofShape: 'gable', streetFacing: [0, -1] })
  const towerCentre: UnitPoint = [naveCentre - naveHalfLength - towerHalfSize + 0.05, 0]
  const towerFrame = axisAlignedFrame(towerCentre, towerHalfSize, towerHalfSize)
  const belfryFrame = axisAlignedFrame(towerCentre, towerHalfSize * 0.8, towerHalfSize * 0.8)
  prism(parts.structure, towerFrame, -0.3, 3.4, TOWER_WALL_COLOR, TOWER_TRIM_COLOR)
  prism(parts.structure, belfryFrame, 3.4, 4.2, TOWER_TRIM_COLOR, TOWER_TRIM_COLOR)
  pyramidRoof(parts.structure, rectangleRing(belfryFrame), 4.2, 2.1, 0.1, SPIRE_COLOR)
}

export function addWaterTower(parts: CityChunkParts, block: CityBlock) {
  addPlaza(parts, block)
  const centre: UnitPoint = [0, 0]
  const shaft = [
    { radius: 0.42, height: -0.3 },
    { radius: 0.42, height: 0.3 },
    { radius: 0.3, height: 0.5 },
    { radius: 0.3, height: 3.3 },
  ]
  lathe(parts.structure, centre, shaft, 10, STEEL_COLOR)
  const tank = [
    { radius: 0.3, height: 3.3 },
    { radius: 0.85, height: 3.55 },
    { radius: 1, height: 4.1 },
    { radius: 0.85, height: 4.65 },
    { radius: 0.3, height: 4.9 },
  ]
  lathe(parts.structure, centre, tank, 12, TANK_COLOR)
  const roof = [
    { radius: 0.9, height: 4.62 },
    { radius: 0.5, height: 5.1 },
    { radius: 0, height: 5.5 },
  ]
  lathe(parts.structure, centre, roof, 12, TANK_ROOF_COLOR)
}

function addSail(soup: TriangleSoup, hubPoint: UnitPoint, angle: number) {
  const along: UnitPoint = [Math.sin(angle), Math.cos(angle)]
  const across: UnitPoint = [Math.cos(angle), -Math.sin(angle)]
  const corner = (distance: number, side: number) =>
    surfacePoint([hubPoint[0] + along[0] * distance + across[0] * side * SAIL_HALF_WIDTH, hubPoint[1]], SAIL_HUB_HEIGHT + along[1] * distance + across[1] * side * SAIL_HALF_WIDTH)
  const [innerLeft, innerRight, outerRight, outerLeft] = [corner(0.2, -1), corner(0.2, 1), corner(SAIL_LENGTH, 1), corner(SAIL_LENGTH, -1)]
  soup.addQuad(innerLeft, innerRight, outerRight, outerLeft, SAIL_COLOR)
  soup.addQuad(innerLeft, outerLeft, outerRight, innerRight, SAIL_FRAME_COLOR)
}

export function addWindmill(parts: CityChunkParts, block: CityBlock) {
  addPlaza(parts, block)
  const centre: UnitPoint = [0, 0.5]
  const body = [
    { radius: 1.05, height: -0.3 },
    { radius: 1.05, height: 0.3 },
    { radius: 0.62, height: 3 },
  ]
  lathe(parts.structure, centre, body, 12, MILL_WALL_COLOR)
  const cap = [
    { radius: 0.72, height: 3 },
    { radius: 0.72, height: 3.2 },
    { radius: 0.4, height: 3.65 },
    { radius: 0, height: 3.9 },
  ]
  lathe(parts.structure, centre, cap, 12, MILL_CAP_COLOR)
  const hubPoint: UnitPoint = [centre[0], centre[1] - 0.8]
  for (let sail = 0; sail < SAIL_COUNT; sail++) addSail(parts.details, hubPoint, Math.PI / 6 + (sail * Math.PI * 2) / SAIL_COUNT)
}
