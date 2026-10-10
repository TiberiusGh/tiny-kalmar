import { Color } from 'three'
import { addHouse } from '../../../buildings/houses'
import { buildingFootprints } from '../../../buildings/footprints'
import { rectangleRing } from '../../../buildings/orientedFrame'
import { prism, pyramidRoof } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addPad, frameAt, LAWN_LIFT } from '../../decor'
import { addBarrel, addCrates, addMarketStall } from '../../furniture'
import { addHouseRow, houseStyle } from '../../houseRows'
import type { PocketParts } from '../../pocketKit'

const HUTS: { centre: UnitPoint; halfLength: number; halfWidth: number; heading: number }[] = [
  { centre: [-7.6, 4.8], halfLength: 1, halfWidth: 0.7, heading: 90 },
  { centre: [7.2, -2.6], halfLength: 1, halfWidth: 0.7, heading: 0 },
  { centre: [2.4, -8], halfLength: 1.1, halfWidth: 0.7, heading: 0 },
  { centre: [-0.6, -8.2], halfLength: 0.9, halfWidth: 0.65, heading: 0 },
  { centre: [7.4, 1.4], halfLength: 0.9, halfWidth: 0.65, heading: 90 },
]

const HUT_FRONT_DIRECTIONS: UnitPoint[] = [[1, 0], [0, 1], [0, 1], [0, 1], [-1, 0]]
const STALLS: { centre: UnitPoint; awning: string }[] = [
  { centre: [2.9, 2.6], awning: '#3d8c8a' },
  { centre: [4.5, 2.6], awning: '#e8803a' },
]
const CRATE_SPOTS: UnitPoint[] = [[-6.6, 3.5], [8.1, -0.6], [3.7, -7.2], [3.1, 1.3]]
const BARREL_SPOTS: UnitPoint[] = [[-6.4, 3.9], [-6.1, 3.5], [6.2, -1.6], [-1.6, -7.2], [5.2, 1.5]]
const NET_COLOR = new Color('#b59b6a')
const SMOKEHOUSE_WALL = new Color('#7a4a3a')
const SMOKEHOUSE_ROOF = new Color('#3f4247')
const CHIMNEY_COLOR = new Color('#9a8c7e')
const SMOKEHOUSE_FRAME = frameAt([6.4, 4.4], 0.7, 0.7)

function addHut(parts: PocketParts, hut: (typeof HUTS)[number], index: number) {
  const outline = rectangleRing(frameAt(hut.centre, hut.halfLength, hut.halfWidth, hut.heading))
  const style = houseStyle('falu', index, 1)
  addHouse(parts.structure, parts.details, outline, style, { hasChimney: false, hasDoor: true, roofShape: 'gable', streetFacing: HUT_FRONT_DIRECTIONS[index] })
  parts.footprints.push(...buildingFootprints(outline))
}

function addSmokehouse(parts: PocketParts) {
  const ring = rectangleRing(SMOKEHOUSE_FRAME)
  prism(parts.structure, SMOKEHOUSE_FRAME, 0, 1.3, SMOKEHOUSE_WALL, SMOKEHOUSE_WALL)
  pyramidRoof(parts.structure, ring, 1.3, 0.7, 0.12, SMOKEHOUSE_ROOF)
  prism(parts.structure, frameAt([6.6, 4.6], 0.14, 0.14), 1.2, 2.5, CHIMNEY_COLOR, CHIMNEY_COLOR)
  parts.footprints.push(...buildingFootprints(ring))
}

function addDryingNet(parts: PocketParts, start: UnitPoint, headingDegrees: number) {
  const frame = frameAt(start, 0.8, 0.02, headingDegrees)
  prism(parts.structure, frame, 0.55, 1.05, NET_COLOR, NET_COLOR)
  for (const along of [-0.8, 0.8]) {
    const post = frameAt([start[0] + Math.cos((headingDegrees * Math.PI) / 180) * along, start[1] + Math.sin((headingDegrees * Math.PI) / 180) * along], 0.05, 0.05)
    prism(parts.structure, post, 0, 1.15, SMOKEHOUSE_WALL, SMOKEHOUSE_WALL)
  }
}

function addFishStalls(parts: PocketParts) {
  for (const stall of STALLS) {
    const frame = frameAt(stall.centre, 0.7, 0.4)
    addMarketStall(parts.structure, frame, new Color(stall.awning))
    parts.footprints.push(...buildingFootprints(rectangleRing(frame)))
  }
}

function addBackHouses(parts: PocketParts) {
  addHouseRow(parts, { start: [-5, 7.1], headingDegrees: 0, widths: [1.7, 1.7], depth: 1.1, levels: [2, 1], palette: 'ochre' })
  addHouseRow(parts, { start: [1.5, 7.1], headingDegrees: 0, widths: [1.8, 1.7], depth: 1.1, levels: [1, 2], palette: 'pastel' })
}

export function addFishingQuarter(parts: PocketParts) {
  HUTS.forEach((hut, index) => addHut(parts, hut, index))
  addSmokehouse(parts)
  addFishStalls(parts)
  addBackHouses(parts)
  addDryingNet(parts, [-7.7, 2.9], 0)
  addDryingNet(parts, [6.5, -4.6], 90)
  addPad(parts.details, frameAt([6.4, 3.2], 1.2, 0.8), LAWN_LIFT, new Color('#b8a98a'))
  for (const spot of CRATE_SPOTS) addCrates(parts.structure, spot, 15)
  for (const spot of BARREL_SPOTS) addBarrel(parts.structure, spot)
}
