import { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'
import { addBoatOnLand, HULL_DEPTH } from '../../furnitureWater'
import { addSlantedBox } from '../../slantedBox'
import { doubleSidedQuad, localSpace, rod, type LocalSpace } from '../../propShapes'
import { asEntity } from '../../sceneEntities'

export const SHIP_POSITION: UnitPoint = [5.0, 0.7]
const SHIP_HEADING_DEGREES = 90
const SHIP_LENGTH = 1.9
const FLOOR_HEIGHT = HULL_DEPTH + 0.02
const MASTS = [{ along: -0.2, height: 1.75, sailBottom: 0.85 }, { along: 0.4, height: 1.45, sailBottom: 0.75 }]
const GANGWAY_HALF_WIDTH = 0.12

const COLORS = {
  hull: new Color('#6b4a33'),
  mast: new Color('#4a3424'),
  sail: new Color('#f1ead6'),
  flag: new Color('#1f1f1f'),
  plank: new Color('#a37650'),
}

function addSail(parts: PocketParts, space: LocalSpace, along: number, top: number, bottom: number) {
  const corner = (across: number, bulge: number, height: number) => space.position(along + bulge, across, height)
  const topCorners = [corner(-0.3, 0, top), corner(0, 0.1, top), corner(0.3, 0, top)]
  const bottomCorners = [corner(-0.3, 0, bottom), corner(0, 0.1, bottom), corner(0.3, 0, bottom)]
  doubleSidedQuad(parts.structure, [topCorners[0], topCorners[1], bottomCorners[1], bottomCorners[0]], COLORS.sail)
  doubleSidedQuad(parts.structure, [topCorners[1], topCorners[2], bottomCorners[2], bottomCorners[1]], COLORS.sail)
  rod(parts.structure, topCorners[0], topCorners[2], 0.02, COLORS.mast, 4)
}

function addMasts(parts: PocketParts, space: LocalSpace) {
  for (const { along, height, sailBottom } of MASTS) {
    rod(parts.structure, space.position(along, 0, FLOOR_HEIGHT), space.position(along, 0, height), 0.035, COLORS.mast, 5)
    addSail(parts, space, along, height - 0.08, sailBottom)
  }
  const topMast = MASTS[0]
  const flagCorners = [[0, topMast.height], [-0.3, topMast.height - 0.03], [-0.3, topMast.height - 0.17], [0, topMast.height - 0.2]]
  doubleSidedQuad(parts.structure, flagCorners.map(([alongOffset, height]) => space.position(topMast.along + alongOffset, 0, height)), COLORS.flag)
}

function addGangway(parts: PocketParts, space: LocalSpace) {
  const start = space.point(0.1, 0.95)
  const end = space.point(0.1, 0.33)
  const heightAt = (offset: number) => (point: UnitPoint) => {
    const progress = Math.hypot(point[0] - start[0], point[1] - start[1]) / Math.hypot(end[0] - start[0], end[1] - start[1])
    return 0.04 + progress * 0.46 + offset
  }
  addSlantedBox(parts.structure, { start, end, halfWidth: GANGWAY_HALF_WIDTH, bottomHeightAt: heightAt(-0.03), topHeightAt: heightAt(0.02), sideColor: COLORS.plank, topColor: COLORS.plank, hasEndCaps: true })
}

export function addPirateShip(parts: PocketParts) {
  asEntity('ride', () => {
    const space = localSpace(SHIP_POSITION, SHIP_HEADING_DEGREES)
    addBoatOnLand(parts.structure, SHIP_POSITION, SHIP_HEADING_DEGREES, SHIP_LENGTH, COLORS.hull)
    addMasts(parts, space)
    rod(parts.structure, space.position(0.8, 0, 0.5), space.position(1.2, 0, 0.75), 0.025, COLORS.mast, 4)
    addGangway(parts, space)
  })
}
