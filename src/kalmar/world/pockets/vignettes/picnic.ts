import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addMeadowGrass, addTree, frameAt } from '../../decor'
import { addBoat, addJetty } from '../../furniture'
import { beam, box, dome, localSpace, post } from '../../propShapes'
import type { PocketParts, WaterBodyDefinition } from '../../pocketKit'
import { addBirch, addBlanket, addPicnicTable, vignette } from './shared'

const POND_CENTRE: UnitPoint = [-0.6, 1.3]
const POND_RADIUS = 2.2
const GRILL_BLACK = new Color('#2b2d33')
const GRILL_RED = new Color('#d9544c')
const REED_GREEN = new Color('#7a9a4a')
const CATTAIL = new Color('#6b4a33')
const BASKET = new Color('#c9a56a')
const LOG_WOOD = new Color('#8a5f3c')
const REED_SPOTS: [number, number, number][] = [[2.5, 0.9, 0], [2.6, 2, 20], [1.4, 3.3, 40], [-0.3, 3.8, 60], [-2.4, 3.2, 80], [-3.2, 1.9, 100], [-3, 0.4, 120]]

function addReeds(parts: PocketParts, base: UnitPoint, lean: number) {
  const space = localSpace(base, lean)
  ;[[0, 0, 1.1], [0.1, 0.07, 0.85], [-0.08, 0.05, 0.95]].forEach(([along, across, height]) => {
    beam(parts.details, space.position(along, across, -0.1), space.position(along + 0.06, across, height), 0.012, REED_GREEN)
    beam(parts.details, space.position(along + 0.06, across, height - 0.28), space.position(along + 0.065, across, height), 0.028, CATTAIL)
  })
}

function addGrill(structure: TriangleSoup, centre: UnitPoint) {
  lathe(structure, centre, [{ radius: 0.12, height: 0.45 }, { radius: 0.32, height: 0.7 }, { radius: 0.34, height: 0.78 }, { radius: 0.3, height: 0.8 }], 8, GRILL_RED)
  lathe(structure, centre, [{ radius: 0.3, height: 0.8 }, { radius: 0, height: 0.8 }], 8, GRILL_BLACK)
  const space = localSpace(centre, 0)
  for (const angle of [0, 120, 240]) {
    const radians = (angle * Math.PI) / 180
    beam(structure, space.position(0.1 * Math.cos(radians), 0.1 * Math.sin(radians), 0.45), space.position(0.3 * Math.cos(radians), 0.3 * Math.sin(radians), 0), 0.02, GRILL_BLACK)
  }
}

function addLogSeats(structure: TriangleSoup, centre: UnitPoint) {
  ;[[0.6, 0], [-0.3, 0.5], [-0.3, -0.5]].forEach(([east, north]) => {
    post(structure, [centre[0] + east, centre[1] + north], 0.16, 0, 0.3, LOG_WOOD, 7)
  })
}

function build(parts: PocketParts) {
  addJetty(parts.structure, [POND_CENTRE[0] + 2.9, POND_CENTRE[1] - 1.3], [POND_CENTRE[0] + 0.4, POND_CENTRE[1] - 0.3], 0.28)
  addBoat(parts.structure, [POND_CENTRE[0] + 0.3, POND_CENTRE[1] - 0.2], 25, 1.5, new Color('#3b8ed0'))
  addPicnicTable(parts.structure, [-1.8, -1.6], 5)
  addPicnicTable(parts.structure, [1.3, -2.3], -15)
  addGrill(parts.structure, [3.2, -0.6])
  addLogSeats(parts.structure, [3.5, -1.8])
  addBlanket(parts.details, [-3.3, -0.6], 20, [new Color('#e07fb0'), new Color('#f7f4ea')])
  box(parts.structure, localSpace([-3.2, -0.5], 20), { along: 0, across: 0, halfLength: 0.15, halfWidth: 0.1, bottom: 0.02, top: 0.2 }, BASKET)
  REED_SPOTS.forEach(([east, north, lean]) => addReeds(parts, [east - 0.2, north - 0.2], lean))
  dome(parts.structure, [0.2, -3.6], 0.16, 0, new Color('#f4a6c0'))
  ;[[-4, 2.4], [-2, 4.3], [3.8, 3], [4.3, -2.6]].forEach((point, index) => addBirch(parts, point as UnitPoint, index))
  addTree(parts, [-4.2, -2.8], 8800)
  addTree(parts, [0.8, 4.4], 8810)
  addMeadowGrass(parts, frameAt([0, 0], 4.5, 4.5), 90, 8801)
}

const pond: WaterBodyDefinition = { points: [[POND_CENTRE[0] - 0.2, POND_CENTRE[1]], [POND_CENTRE[0] + 0.2, POND_CENTRE[1]]], radii: [POND_RADIUS, POND_RADIUS] }

export const picnic = vignette(5, build, [pond])
