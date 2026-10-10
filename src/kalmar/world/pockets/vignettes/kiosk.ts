import { Color } from 'three'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { lathe } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addLampPost, addTree, frameAt } from '../../decor'
import { addBike, addPlanter, addSignpost, addSquare } from '../../furniture'
import { addAwning } from '../../furnitureStructures'
import { box, dome, localSpace, post, type LocalSpace } from '../../propShapes'
import type { PocketParts } from '../../pocketKit'
import { vignette } from './shared'

const KIOSK_BODY = new Color('#8fd0c4')
const KIOSK_GLASS = new Color('#d4ecf1')
const KIOSK_TRIM = new Color('#f7f4ea')
const KIOSK_ROOF = new Color('#d9544c')
const HATCH = new Color('#3a3f47')
const COUNTER = new Color('#e8d9b8')
const CONE_WAFFLE = new Color('#d9a45c')
const SCOOP_COLORS = [new Color('#f4a6c0'), new Color('#fff1c9'), new Color('#8a5a44')]
const CHERRY = new Color('#d9302f')
const TABLE_TOP = new Color('#f7f4ea')
const TABLE_LEG = new Color('#3f4a52')
const CHAIR_SEAT = new Color('#f2b630')
const PARASOL_COLORS = ['#d9544c', '#f2b630', '#2fa59a'].map((hex) => new Color(hex))
const BIN_GREEN = new Color('#4a6a58')
const BIN_LID = new Color('#2f3f37')
const KIOSK_CENTRE: UnitPoint = [0, 1.9]
const KIOSK_HALF_LENGTH = 0.95
const KIOSK_HALF_WIDTH = 0.7
const KIOSK_HEADING = 0

function addKioskBody(parts: PocketParts) {
  const space = localSpace(KIOSK_CENTRE, KIOSK_HEADING)
  const bodyFrame = frameAt(KIOSK_CENTRE, KIOSK_HALF_LENGTH, KIOSK_HALF_WIDTH, KIOSK_HEADING)
  box(parts.structure, space, { along: 0, across: 0, halfLength: KIOSK_HALF_LENGTH, halfWidth: KIOSK_HALF_WIDTH, bottom: 0, top: 0.65 }, KIOSK_BODY, COUNTER)
  box(parts.structure, space, { along: 0, across: 0.05, halfLength: KIOSK_HALF_LENGTH - 0.07, halfWidth: KIOSK_HALF_WIDTH - 0.1, bottom: 0.65, top: 1.45 }, KIOSK_GLASS)
  box(parts.structure, space, { along: 0, across: -KIOSK_HALF_WIDTH + 0.08, halfLength: 0.6, halfWidth: 0.04, bottom: 0.7, top: 1.3 }, HATCH)
  for (const along of [-1, 1]) {
    for (const across of [-1, 1]) box(parts.structure, space, { along: along * (KIOSK_HALF_LENGTH - 0.04), across: across * (KIOSK_HALF_WIDTH - 0.04), halfLength: 0.05, halfWidth: 0.05, bottom: 0.65, top: 1.46 }, KIOSK_TRIM)
  }
  addRoofSupports(parts.structure, space)
  parts.footprints.push(...buildingFootprints(rectangleRing(bodyFrame)))
  addAwning(parts.structure, localSpace(KIOSK_CENTRE, KIOSK_HEADING + 180), KIOSK_HALF_LENGTH, KIOSK_HALF_WIDTH, KIOSK_ROOF)
}

function addRoofSupports(structure: TriangleSoup, space: LocalSpace) {
  for (const along of [-1, 1]) {
    box(structure, space, { along: along * (KIOSK_HALF_LENGTH - 0.04), across: KIOSK_HALF_WIDTH - 0.04, halfLength: 0.04, halfWidth: 0.04, bottom: 1.45, top: 1.78 }, KIOSK_TRIM)
    box(structure, space, { along: along * (KIOSK_HALF_LENGTH - 0.04), across: -KIOSK_HALF_WIDTH + 0.04, halfLength: 0.04, halfWidth: 0.04, bottom: 1.45, top: 1.48 }, KIOSK_TRIM)
  }
}

function addIceCreamSign(structure: TriangleSoup) {
  const coneBottom = 1.95
  post(structure, KIOSK_CENTRE, 0.04, 1.45, coneBottom, TABLE_LEG)
  lathe(structure, KIOSK_CENTRE, [{ radius: 0, height: coneBottom }, { radius: 0.3, height: coneBottom + 0.95 }], 8, CONE_WAFFLE)
  lathe(structure, KIOSK_CENTRE, [{ radius: 0.3, height: coneBottom + 0.95 }, { radius: 0.38, height: coneBottom + 1.1 }, { radius: 0.3, height: coneBottom + 1.3 }], 8, SCOOP_COLORS[0])
  dome(structure, KIOSK_CENTRE, 0.32, coneBottom + 1.3, SCOOP_COLORS[1], 8)
  dome(structure, KIOSK_CENTRE, 0.07, coneBottom + 1.62, CHERRY)
}

function addCafeTable(parts: PocketParts, centre: UnitPoint, parasolColor: Color) {
  post(parts.structure, centre, 0.04, 0, 0.5, TABLE_LEG)
  lathe(parts.structure, centre, [{ radius: 0.32, height: 0.5 }, { radius: 0.32, height: 0.55 }, { radius: 0, height: 0.55 }], 8, TABLE_TOP)
  post(parts.structure, centre, 0.025, 0.55, 1.75, TABLE_LEG)
  lathe(parts.structure, centre, [{ radius: 0.75, height: 1.55 }, { radius: 0.5, height: 1.72 }, { radius: 0, height: 1.88 }], 8, parasolColor)
  for (const angle of [60, 240]) {
    const chair = localSpace(centre, angle).point(0.62, 0)
    box(parts.structure, localSpace(chair, angle), { along: 0, across: 0, halfLength: 0.13, halfWidth: 0.13, bottom: 0, top: 0.3 }, CHAIR_SEAT)
    box(parts.structure, localSpace(chair, angle), { along: 0.11, across: 0, halfLength: 0.025, halfWidth: 0.13, bottom: 0.3, top: 0.58 }, CHAIR_SEAT)
  }
}

function addBin(structure: TriangleSoup, centre: UnitPoint) {
  lathe(structure, centre, [{ radius: 0.2, height: 0 }, { radius: 0.25, height: 0.7 }, { radius: 0.27, height: 0.75 }, { radius: 0, height: 0.75 }], 8, BIN_GREEN)
  lathe(structure, centre, [{ radius: 0.27, height: 0.75 }, { radius: 0.2, height: 0.82 }, { radius: 0, height: 0.82 }], 8, BIN_LID)
}

function build(parts: PocketParts) {
  addSquare(parts.details, frameAt([0, 0.3], 3.2, 3.6, 0), 'flagstone')
  addKioskBody(parts)
  addIceCreamSign(parts.structure)
  addCafeTable(parts, [-2.1, -0.4], PARASOL_COLORS[0])
  addCafeTable(parts, [2, -0.6], PARASOL_COLORS[1])
  addCafeTable(parts, [0.2, -1.8], PARASOL_COLORS[2])
  addBike(parts.structure, [-3.3, 1.7], 80)
  addBike(parts.structure, [-3.3, 2.4], 100)
  addBike(parts.structure, [3.4, 1.6], 90)
  addBin(parts.structure, [1.5, 1.2])
  addBench(parts.structure, [-3.2, -2.2], 20)
  addBench(parts.structure, [3.3, -2.5], 160)
  addLampPost(parts.structure, [-2.1, 2.8])
  addLampPost(parts.structure, [2.1, 2.8])
  addPlanter(parts.structure, [-1.2, 3.1], 0)
  addPlanter(parts.structure, [1.2, 3.1], 0)
  addSignpost(parts.structure, [2.6, -3.5], 70)
  ;[[-4.2, 3.2], [4.3, 3], [-4.4, -1], [4.4, -1.4]].forEach((point, index) => addTree(parts, point as UnitPoint, 8500 + index * 9))
}

export const kiosk = vignette(4.6, build)
