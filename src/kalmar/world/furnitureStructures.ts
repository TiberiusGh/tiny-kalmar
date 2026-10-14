import { asEntity } from './sceneEntities'
import { Color } from 'three'
import type { OrientedFrame } from '../buildings/orientedFrame'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { box, cuboid, dome, localSpace, polygonBoard, post, type LocalSpace } from './propShapes'
import { frameAt } from './decor'
import { registerBenchSeat } from './benchSeats'
import { recordSolid } from './solidFootprints'

const STALL_WOOD = new Color('#a37650')
const STALL_TOP = new Color('#d9b88a')
const STALL_POLE = new Color('#6b4a33')
const AWNING_WHITE = new Color('#f7f4ea')
const GOODS_COLORS = ['#d9453d', '#f2a33a', '#7bbf5a', '#b58be0'].map((hex) => new Color(hex))
const SHELTER_ROOF = new Color('#2f6f8f')
const SHELTER_FRAME = new Color('#3f4a52')
const SHELTER_GLASS = new Color('#bfdbe6')
const SHELTER_BENCH = new Color('#a37650')
const SIGN_BLUE = new Color('#2f6f8f')
const SIGN_WHITE = new Color('#f7f4ea')
const AWNING_STRIPES = 6
const AWNING_BACK = { top: 1.85, bottom: 1.79 }
const AWNING_FRONT = { top: 1.55, bottom: 1.4 }
const AWNING_OVERHANG = 0.25

function frameHeadingDegrees(frame: OrientedFrame) {
  return (Math.atan2(frame.alongAxis[1], frame.alongAxis[0]) * 180) / Math.PI
}

export function addAwning(structure: TriangleSoup, space: LocalSpace, halfLength: number, halfWidth: number, stripeColor: Color, lift = 0) {
  const stripeLength = (halfLength * 2 + 0.2) / AWNING_STRIPES
  for (let stripe = 0; stripe < AWNING_STRIPES; stripe++) {
    const [start, end] = [-halfLength - 0.1 + stripe * stripeLength, -halfLength - 0.1 + (stripe + 1) * stripeLength]
    const edge = (along: number, across: number, height: number) => space.position(along, across, height)
    const corners = [
      edge(start, -halfWidth, AWNING_BACK.bottom + lift), edge(end, -halfWidth, AWNING_BACK.bottom + lift),
      edge(end, -halfWidth, AWNING_BACK.top + lift), edge(start, -halfWidth, AWNING_BACK.top + lift),
      edge(start, halfWidth + AWNING_OVERHANG, AWNING_FRONT.bottom + lift), edge(end, halfWidth + AWNING_OVERHANG, AWNING_FRONT.bottom + lift),
      edge(end, halfWidth + AWNING_OVERHANG, AWNING_FRONT.top + lift), edge(start, halfWidth + AWNING_OVERHANG, AWNING_FRONT.top + lift),
    ]
    cuboid(structure, corners, stripe % 2 === 0 ? stripeColor : AWNING_WHITE)
  }
}

export function addMarketStall(structure: TriangleSoup, frame: OrientedFrame, awningColor: Color) {
  asEntity('stall', () => {
    recordSolid('stall', frame)
    const space = localSpace(frame.centre, frameHeadingDegrees(frame))
    const { halfLength, halfWidth } = frame
    box(structure, space, { along: 0, across: 0, halfLength, halfWidth, bottom: 0, top: 0.62 }, STALL_WOOD, STALL_TOP)
    for (const along of [-halfLength + 0.05, halfLength - 0.05]) {
      for (const across of [-halfWidth + 0.05, halfWidth - 0.05]) post(structure, space.point(along, across), 0.035, 0, 1.8, STALL_POLE)
    }
    addAwning(structure, space, halfLength, halfWidth, awningColor)
    GOODS_COLORS.forEach((color, index) => {
      const along = ((index + 0.5) / GOODS_COLORS.length - 0.5) * (halfLength * 2 - 0.3)
      dome(structure, space.point(along, 0), 0.1, 0.62, color)
    })
  })
}

function addShelterBench(structure: TriangleSoup, space: LocalSpace) {
  box(structure, space, { along: 0, across: -0.1, halfLength: 0.55, halfWidth: 0.11, bottom: 0.4, top: 0.46 }, SHELTER_BENCH)
  for (const along of [-0.45, 0.45]) box(structure, space, { along, across: -0.1, halfLength: 0.04, halfWidth: 0.08, bottom: 0, top: 0.4 }, SHELTER_FRAME)
  registerBenchSeat(structure, { position: space.position(0, -0.05, 0), facing: space.position(0, 1, 0).sub(space.position(0, 0, 0)).normalize() })
}

function addBusSign(structure: TriangleSoup, space: LocalSpace) {
  const signPoint = space.point(1.1, 0.1)
  post(structure, signPoint, 0.035, 0, 2.2, SHELTER_FRAME)
  const signSpace = localSpace(signPoint, space.headingDegrees)
  polygonBoard(structure, signSpace, [[-0.17, -0.02], [0.17, -0.02], [0.17, 0.02], [-0.17, 0.02]], 2.0, 2.4, SIGN_BLUE, SIGN_BLUE)
  box(structure, signSpace, { along: 0, across: 0.03, halfLength: 0.12, halfWidth: 0.012, bottom: 2.1, top: 2.3 }, SIGN_WHITE)
}

export function addBusStop(structure: TriangleSoup, point: UnitPoint, headingDegrees = 0) {
  asEntity('busStop', () => {
    recordSolid('busStop', frameAt(point, 0.8, 0.3, headingDegrees))
    const space = localSpace(point, headingDegrees)
    box(structure, space, { along: 0, across: 0, halfLength: 0.9, halfWidth: 0.42, bottom: 1.72, top: 1.82 }, SHELTER_ROOF)
    box(structure, space, { along: 0, across: -0.3, halfLength: 0.8, halfWidth: 0.015, bottom: 0.3, top: 1.72 }, SHELTER_GLASS)
    for (const along of [-0.8, 0.8]) box(structure, space, { along, across: -0.3, halfLength: 0.04, halfWidth: 0.04, bottom: 0, top: 1.72 }, SHELTER_FRAME)
    box(structure, space, { along: -0.8, across: 0, halfLength: 0.015, halfWidth: 0.3, bottom: 0.3, top: 1.72 }, SHELTER_GLASS)
    addShelterBench(structure, space)
    addBusSign(structure, space)
  })
}
