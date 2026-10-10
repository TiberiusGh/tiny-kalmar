import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addFlowerBed, addHedge, addPad, addTree, frameAt, LAWN_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const GRANITE = new Color('#9ea4aa')
const GRANITE_LIGHT = new Color('#bcc1c5')
const LAWN = new Color('#8fd069')
const SQUARE_START_ANGLE = Math.PI / 4

const STEPS = [
  { halfSize: 0.8, bottom: 0, top: 0.18 },
  { halfSize: 0.65, bottom: 0.18, top: 0.36 },
  { halfSize: 0.5, bottom: 0.36, top: 0.8 },
]

function addPlinth(parts: PocketParts, centre: UnitPoint) {
  for (const step of STEPS) prism(parts.structure, frameAt(centre, step.halfSize, step.halfSize), step.bottom, step.top, GRANITE_LIGHT, GRANITE_LIGHT)
}

function addObelisk(parts: PocketParts, centre: UnitPoint) {
  const profile = [{ radius: 0.36, height: 0.8 }, { radius: 0.2, height: 3.4 }, { radius: 0, height: 3.9 }]
  lathe(parts.structure, centre, profile, 4, GRANITE, SQUARE_START_ANGLE)
}

function addParkCorner(parts: PocketParts, centre: UnitPoint) {
  addPad(parts.details, frameAt([centre[0] + 0.3, centre[1] - 0.1], 2.1, 1.6), LAWN_LIFT, LAWN)
  addHedge(parts.structure, frameAt([centre[0] - 1.6, centre[1] - 1.9], 1.4, 0.15), 0.4)
  addFlowerBed(parts, frameAt([centre[0] - 1.9, centre[1] + 0.9], 0.5, 0.35), 4201)
  addFlowerBed(parts, frameAt([centre[0] + 1.6, centre[1] - 1.1], 0.5, 0.3), 4202)
  addBench(parts.structure, [centre[0] + 0.4, centre[1] + 1.3], 0)
  addTree(parts, [centre[0] - 1.9, centre[1] - 0.6], 4203)
}

export function addUnionMonument(parts: PocketParts, centre: UnitPoint) {
  addParkCorner(parts, centre)
  addPlinth(parts, centre)
  addObelisk(parts, centre)
}
