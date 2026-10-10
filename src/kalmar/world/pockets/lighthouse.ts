import { Color } from 'three'
import { addDoor } from '../../buildings/facade'
import { addHouse } from '../../buildings/houses'
import { PLINTH_DARKNESS } from '../../buildings/palette'
import { rectangleRing } from '../../buildings/orientedFrame'
import { lathe } from '../../buildings/primitives'
import { levelsToHeight } from '../../projection'
import type { UnitPoint } from '../../sphericalGeometry'
import { buildingFootprints } from '../../buildings/footprints'
import { addMeadowGrass, addTrees, frameAt } from '../decor'
import type { PocketKit, PocketParts } from '../pocketKit'

const TOWER_BASE: UnitPoint = [0, 0]
const TOWER_BAND_HEIGHTS = [0, 1.15, 2.3, 3.45, 4.6]
const TOWER_BASE_RADIUS = 1
const TOWER_TOP_RADIUS = 0.62
const GALLERY_HEIGHT = 4.6
const LANTERN_HEIGHT = 5.5
const SEGMENTS = 10

const COLORS = {
  red: new Color('#d9544c'),
  white: new Color('#f7f3e8'),
  gallery: new Color('#3f4a52'),
  lantern: new Color('#ffe9a8'),
  lanternRoof: new Color('#d9544c'),
  rock: new Color('#8e8f93'),
  rockDark: new Color('#6f7378'),
  door: new Color('#35566b'),
  stone: new Color('#b7b1a3'),
}

const ROCKS: { point: UnitPoint; radius: number; height: number; start: number }[] = [
  { point: [1.9, 1.2], radius: 1, height: 0.8, start: 0.3 },
  { point: [-1.8, 1.6], radius: 1.2, height: 1.1, start: 0.7 },
  { point: [0.4, -2], radius: 1.4, height: 0.9, start: 0.1 },
  { point: [-2.6, -1.1], radius: 0.9, height: 0.6, start: 0.5 },
  { point: [2.8, -1.4], radius: 0.8, height: 0.7, start: 0.9 },
  { point: [4.1, 1.6], radius: 0.6, height: 0.4, start: 0.2 },
]

function towerRadiusAt(height: number) {
  return TOWER_BASE_RADIUS + ((TOWER_TOP_RADIUS - TOWER_BASE_RADIUS) * height) / GALLERY_HEIGHT
}

function addTower(parts: PocketParts) {
  TOWER_BAND_HEIGHTS.slice(0, -1).forEach((bottom, band) => {
    const top = TOWER_BAND_HEIGHTS[band + 1]
    const color = band % 2 === 0 ? COLORS.white : COLORS.red
    lathe(parts.structure, TOWER_BASE, [{ radius: towerRadiusAt(bottom), height: bottom }, { radius: towerRadiusAt(top), height: top }], SEGMENTS, color)
  })
  lathe(parts.structure, TOWER_BASE, [{ radius: 1.1, height: -0.3 }, { radius: 1.1, height: 0.25 }], SEGMENTS, COLORS.stone)
  lathe(parts.structure, TOWER_BASE, [{ radius: 0.75, height: GALLERY_HEIGHT - 0.1 }, { radius: 0.95, height: GALLERY_HEIGHT }, { radius: 0.95, height: GALLERY_HEIGHT + 0.12 }, { radius: 0.55, height: GALLERY_HEIGHT + 0.12 }], SEGMENTS, COLORS.gallery)
  lathe(parts.structure, TOWER_BASE, [{ radius: 0.48, height: GALLERY_HEIGHT + 0.12 }, { radius: 0.48, height: LANTERN_HEIGHT }], SEGMENTS, COLORS.lantern)
  lathe(parts.structure, TOWER_BASE, [{ radius: 0.7, height: LANTERN_HEIGHT }, { radius: 0.5, height: LANTERN_HEIGHT + 0.35 }, { radius: 0.1, height: LANTERN_HEIGHT + 0.75 }, { radius: 0, height: LANTERN_HEIGHT + 0.95 }], SEGMENTS, COLORS.lanternRoof)
  const ring = rectangleRing(frameAt([0, -towerRadiusAt(0.6) + 0.02], 0.3, 0.02))
  addDoor(parts.details, ring[0], ring[1], 0.5, 0.45, 0.8, COLORS.door)
}

function addRocks(parts: PocketParts) {
  ROCKS.forEach((rock, index) => {
    const color = index % 2 === 0 ? COLORS.rock : COLORS.rockDark
    lathe(parts.structure, rock.point, [{ radius: rock.radius, height: -0.3 }, { radius: rock.radius * 0.92, height: rock.height * 0.55 }, { radius: rock.radius * 0.55, height: rock.height }, { radius: 0, height: rock.height * 1.08 }], 7, color, rock.start)
  })
}

function addKeeperCottage(parts: PocketParts) {
  const facade = new Color('#f4efe0')
  const style = { facade, plinth: facade.clone().multiplyScalar(PLINTH_DARKNESS), roof: new Color('#b5503c'), wallHeight: levelsToHeight(2), seed: 11 }
  const outline = rectangleRing(frameAt([-6.4, -3.2], 1.2, 0.8, 0))
  addHouse(parts.structure, parts.details, outline, style, { hasChimney: true, hasDoor: true, roofShape: 'gable', streetFacing: [0, -1] })
  parts.footprints.push(...buildingFootprints(outline))
}

function build(parts: PocketParts) {
  addTower(parts)
  addRocks(parts)
  addKeeperCottage(parts)
  addTrees(parts, [[-9, 2], [-8.2, 6.4], [-4.4, 7.6]], 9500)
  addMeadowGrass(parts, frameAt([-6, 1], 6, 7), 80, 9601)
}

export const lighthouse: PocketKit = { build, flatRadius: 12, waterBodies: [], places: {} }
