import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { hippedRoof, lathe } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addFlowerBed, addMeadowGrass, addTree, frameAt } from '../../decor'
import { addFence } from '../../furniture'
import { beam, box, cuboid, localSpace, type LocalSpace } from '../../propShapes'
import type { PocketParts } from '../../pocketKit'
import { addRoundBale, vignette } from './shared'

const MILL_CENTRE: UnitPoint = [0.3, 0.6]
const MILL_HEADING = -50
const BODY_BOTTOM = 1.2
const BODY_TOP = 2.9
const HUB_HEIGHT = 2.75
const SAIL_REACH = 1.55
const SAIL_ANGLE_OFFSET = 0.4
const DARK_WOOD = new Color('#a47c56')
const MID_WOOD = new Color('#9a7550')
const ROOF = new Color('#8c6a52')
const SAIL_CLOTH = new Color('#eadcb4')
const SAIL_STOCK = new Color('#3a2a1f')
const MOUND_STONE = new Color('#a3a199')
const MOUND_DARK = new Color('#85847d')
const BALE_BOX = new Color('#e0c068')
const BALE_STRING = new Color('#a67c2e')

function addMound(structure: TriangleSoup) {
  lathe(structure, MILL_CENTRE, [{ radius: 1.15, height: -0.2 }, { radius: 1.1, height: 0.2 }, { radius: 0.8, height: 0.42 }, { radius: 0, height: 0.42 }], 8, MOUND_STONE)
  lathe(structure, MILL_CENTRE, [{ radius: 1.12, height: 0.1 }, { radius: 1.1, height: 0.2 }, { radius: 0.9, height: 0.34 }], 8, MOUND_DARK, 0.4)
}

function addTrestle(structure: TriangleSoup, space: LocalSpace) {
  box(structure, space, { along: 0, across: 0, halfLength: 0.09, halfWidth: 0.09, bottom: 0.4, top: BODY_BOTTOM }, MID_WOOD)
  for (const [along, across] of [[0.55, 0], [-0.55, 0], [0, 0.55], [0, -0.55]]) {
    beam(structure, space.position(along, across, 0.42), space.position(along * 0.2, across * 0.2, BODY_BOTTOM - 0.1), 0.04, MID_WOOD)
  }
}

function addBody(structure: TriangleSoup, space: LocalSpace) {
  const bottomHalf = 0.55
  const topHalf = 0.4
  const corner = (along: number, across: number, height: number) => space.position(along, across, height)
  const at = (half: number, height: number) => [corner(-half, -half, height), corner(half, -half, height), corner(half, half, height), corner(-half, half, height)]
  cuboid(structure, [...at(bottomHalf, BODY_BOTTOM), ...at(topHalf, BODY_TOP)], DARK_WOOD)
  hippedRoof(structure, space.frame(0, 0, topHalf, topHalf * 0.9), BODY_TOP, 0.55, 0.12, ROOF)
}

function addSail(structure: TriangleSoup, space: LocalSpace, angle: number) {
  const hubAlong = 0.62
  const direction = [Math.cos(angle), Math.sin(angle)]
  const sidewaysDirection = [-direction[1], direction[0]]
  const pointAt = (reach: number, sideways: number, along: number) =>
    space.position(along, direction[0] * reach + sidewaysDirection[0] * sideways, HUB_HEIGHT + direction[1] * reach + sidewaysDirection[1] * sideways)
  const outline: [number, number][] = [[0.3, 0.05], [SAIL_REACH, 0.05], [SAIL_REACH, 0.42], [0.3, 0.42]]
  const ring = (along: number) => outline.map(([reach, sideways]) => pointAt(reach, sideways, along))
  cuboid(structure, [...ring(hubAlong - 0.02), ...ring(hubAlong + 0.02)], SAIL_CLOTH)
  beam(structure, pointAt(0, 0, hubAlong + 0.03), pointAt(SAIL_REACH, 0, hubAlong + 0.03), 0.035, SAIL_STOCK)
}

function addSails(structure: TriangleSoup, space: LocalSpace) {
  for (let sail = 0; sail < 4; sail++) addSail(structure, space, SAIL_ANGLE_OFFSET + (sail * Math.PI) / 2)
  box(structure, space, { along: 0.62, across: 0, halfLength: 0.1, halfWidth: 0.1, bottom: HUB_HEIGHT - 0.1, top: HUB_HEIGHT + 0.1 }, SAIL_STOCK)
}

function addTailPole(structure: TriangleSoup, space: LocalSpace) {
  beam(structure, space.position(-0.45, 0, BODY_BOTTOM + 0.2), space.position(-2.1, 0, 0.2), 0.05, MID_WOOD)
  for (const step of [0.25, 0.5, 0.75]) {
    const along = -0.45 - step * 1.65
    box(structure, space, { along, across: 0, halfLength: 0.025, halfWidth: 0.18, bottom: 0.2 + (1 - step) * (BODY_BOTTOM) * 0.9, top: 0.25 + (1 - step) * BODY_BOTTOM * 0.9 }, MID_WOOD)
  }
}

function addMill(parts: PocketParts) {
  const space = localSpace(MILL_CENTRE, MILL_HEADING)
  addMound(parts.structure)
  addTrestle(parts.structure, space)
  addBody(parts.structure, space)
  addSails(parts.structure, space)
  addTailPole(parts.structure, space)
  parts.footprints.push(...buildingFootprints(rectangleRing(space.frame(0, 0, 1, 1))))
}

function addHayArea(parts: PocketParts) {
  addRoundBale(parts.structure, [3, -1.2])
  addRoundBale(parts.structure, [3.6, -0.4])
  addRoundBale(parts.structure, [3.3, -0.8], 0.55)
  const pile = localSpace([-2.8, -2.2], 15)
  for (const [along, across, bottom] of [[0, 0, 0], [0.42, 0, 0], [0.2, 0.05, 0.22]]) {
    box(parts.structure, pile, { along, across, halfLength: 0.2, halfWidth: 0.14, bottom, top: bottom + 0.22 }, BALE_BOX)
    box(parts.structure, pile, { along, across, halfLength: 0.205, halfWidth: 0.145, bottom: bottom + 0.08, top: bottom + 0.11 }, BALE_STRING)
  }
}

function build(parts: PocketParts) {
  addMill(parts)
  const wallArc: UnitPoint[] = [160, 185, 210, 235, 255].map((degrees) => [Math.cos((degrees * Math.PI) / 180) * 4.2, Math.sin((degrees * Math.PI) / 180) * 4.2])
  addFence(parts.structure, wallArc, 'stone')
  addFence(parts.structure, [[2.2, 3.4], [3.2, 3], [4, 2.2], [4.3, 1.2]], 'stone')
  addHayArea(parts)
  addFlowerBed(parts, frameAt([-2.4, 1.6], 0.8, 0.3, -20), 31)
  addFlowerBed(parts, frameAt([2.3, 2], 0.7, 0.3, 30), 32)
  addFlowerBed(parts, frameAt([0.8, -2.6], 0.9, 0.25, 0), 33)
  addTree(parts, [-3.4, 3.1], 8600)
  addTree(parts, [-1, 4.3], 8610)
  addMeadowGrass(parts, frameAt([0, 0], 4.5, 4.5), 110, 8601)
}

export const windmill = vignette(4.9, build)
