import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addDiscPad, addFlowerBed, addMeadowGrass, frameAt, LAWN_LIFT } from '../../decor'
import { addFlagPole } from '../../furniture'
import { beam, box, dome, localSpace } from '../../propShapes'
import type { PocketParts } from '../../pocketKit'
import { addBirch, addBlanket, addPicnicTable, vignette } from './shared'

const POLE_LEAF = new Color('#4f9b55')
const GARLAND_LEAF = new Color('#3f8a4a')
const POLE_BASE = new Color('#b7b1a3')
const DANCE_FLOOR = new Color('#e6d9b0')
const FLOWER_COLORS = ['#f06a8b', '#f5c542', '#ffffff', '#b58be0', '#4fa3e0'].map((hex) => new Color(hex))
const RIBBON_COLORS = [new Color('#006aa7'), new Color('#fecc00')]
const CLOTH = new Color('#f7f4ea')
const BASKET = new Color('#c9a56a')
const POLE_HEIGHT = 4.3
const ARM_HEIGHT = 3.7
const ARM_REACH = 0.85
const RING_RADIUS = 0.42
const RING_SEGMENTS = 8

function addGarlandRing(parts: PocketParts, centre: UnitPoint, armHeight: number, side: number) {
  const space = localSpace(centre, 0)
  const ringCentre = armHeight - 0.15 - RING_RADIUS
  const ringPoint = (step: number) => {
    const angle = (step / RING_SEGMENTS) * Math.PI * 2
    return space.position(0, side * ARM_REACH + Math.cos(angle) * RING_RADIUS, ringCentre + Math.sin(angle) * RING_RADIUS)
  }
  for (let step = 0; step < RING_SEGMENTS; step++) {
    beam(parts.structure, ringPoint(step), ringPoint(step + 1), 0.035, GARLAND_LEAF)
    if (step % 2 === 0) dome(parts.structure, space.point(0, side * ARM_REACH + Math.cos((step / RING_SEGMENTS) * Math.PI * 2) * RING_RADIUS), 0.07, ringCentre + Math.sin((step / RING_SEGMENTS) * Math.PI * 2) * RING_RADIUS - 0.03, FLOWER_COLORS[step % FLOWER_COLORS.length])
  }
  beam(parts.structure, space.position(0, side * ARM_REACH, armHeight), space.position(0, side * ARM_REACH, armHeight - 0.15), 0.02, POLE_LEAF)
}

function addMaypole(parts: PocketParts, centre: UnitPoint) {
  const space = localSpace(centre, 0)
  lathe(parts.structure, centre, [{ radius: 0.35, height: 0 }, { radius: 0.28, height: 0.2 }, { radius: 0.1, height: 0.25 }], 8, POLE_BASE)
  lathe(parts.structure, centre, [{ radius: 0.09, height: 0.2 }, { radius: 0.07, height: POLE_HEIGHT }, { radius: 0, height: POLE_HEIGHT + 0.1 }], 6, POLE_LEAF)
  beam(parts.structure, space.position(0, -ARM_REACH, ARM_HEIGHT), space.position(0, ARM_REACH, ARM_HEIGHT), 0.05, POLE_LEAF)
  for (const side of [-1, 1]) addGarlandRing(parts, centre, ARM_HEIGHT, side)
  for (const height of [0.6, 1.2, 1.8, 2.4, 3]) {
    dome(parts.structure, centre, 0.13, height, FLOWER_COLORS[Math.floor(height * 3) % FLOWER_COLORS.length])
  }
  dome(parts.structure, centre, 0.2, POLE_HEIGHT + 0.05, FLOWER_COLORS[1])
}

function addRibbons(parts: PocketParts, centre: UnitPoint) {
  const space = localSpace(centre, 45)
  const anchors: [number, number][] = [[1.6, 0], [0, 1.6], [-1.6, 0], [0, -1.6]]
  anchors.forEach(([along, across], index) => {
    beam(parts.details, space.position(0, 0, POLE_HEIGHT - 0.1), space.position(along, across, 0.1), 0.012, RIBBON_COLORS[index % 2])
  })
}

function addTableSetting(parts: PocketParts, centre: UnitPoint, headingDegrees: number) {
  const space = localSpace(centre, headingDegrees)
  addPicnicTable(parts.structure, centre, headingDegrees, 1.3)
  box(parts.structure, space, { along: 0, across: 0, halfLength: 1.2, halfWidth: 0.17, bottom: 0.52, top: 0.535 }, CLOTH)
  ;[-0.8, 0, 0.8].forEach((along, index) => dome(parts.structure, space.point(along, 0), 0.09, 0.535, FLOWER_COLORS[index]))
}

function addBlanketSetting(parts: PocketParts, centre: UnitPoint, headingDegrees: number, colors: [Color, Color]) {
  addBlanket(parts.details, centre, headingDegrees, colors)
  const space = localSpace(centre, headingDegrees)
  box(parts.structure, space, { along: 0.1, across: 0.1, halfLength: 0.16, halfWidth: 0.11, bottom: 0.02, top: 0.2 }, BASKET)
}

function build(parts: PocketParts) {
  const poleCentre: UnitPoint = [0.3, 0.4]
  addDiscPad(parts.details, poleCentre, 1.6, LAWN_LIFT, DANCE_FLOOR)
  addMaypole(parts, poleCentre)
  addRibbons(parts, poleCentre)
  addTableSetting(parts, [-1.6, 3], 8)
  addBlanketSetting(parts, [2.8, -1.3], 25, [new Color('#d9544c'), new Color('#f7f4ea')])
  addBlanketSetting(parts, [-2.8, -1.4], -15, [new Color('#4f8fc9'), new Color('#f7f4ea')])
  addFlagPole(parts.structure, [3.4, 1.6])
  addFlagPole(parts.structure, [-3.5, 0.9])
  addFlowerBed(parts, frameAt([2.2, 3], 0.7, 0.25, 20), 21)
  addFlowerBed(parts, frameAt([-3.6, -3.3], 0.6, 0.25, -20), 22)
  ;[[-4.2, 2.6], [4.3, 2.4], [-1, 4.4], [4, -3.4], [-4.3, -3.4], [1.6, 4.3], [-2.2, 1.6]].forEach((point, index) => addBirch(parts, point as UnitPoint, index))
  addMeadowGrass(parts, frameAt([0, 0], 4.4, 4.4), 120, 8401)
}

export const midsummer = vignette(4.8, build)
