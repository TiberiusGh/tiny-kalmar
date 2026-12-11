import type { UnitPoint } from '../../sphericalGeometry'
import type { PocketKit } from '../pocketKit'

export const STRAIT_CENTRE_OFFSET = 9.5
export const STRAIT_HALF_WIDTH = 3
export const ISLAND_STRAIGHT_HALF_LENGTH = 19
const SIDE_STEP = 3
const CAP_SEGMENTS = 8

function straightSide(east: number, fromNorth: number, toNorth: number): UnitPoint[] {
  const count = Math.round(Math.abs(toNorth - fromNorth) / SIDE_STEP)
  return Array.from({ length: count }, (_, index) => [east, fromNorth + ((toNorth - fromNorth) * index) / count])
}

function capArc(centreNorth: number, startAngle: number): UnitPoint[] {
  return Array.from({ length: CAP_SEGMENTS }, (_, index) => {
    const angle = startAngle + (index / CAP_SEGMENTS) * Math.PI
    return [Math.cos(angle) * STRAIT_CENTRE_OFFSET, centreNorth + Math.sin(angle) * STRAIT_CENTRE_OFFSET]
  })
}

function stadiumLoop(): UnitPoint[] {
  return [
    ...straightSide(STRAIT_CENTRE_OFFSET, -ISLAND_STRAIGHT_HALF_LENGTH, ISLAND_STRAIGHT_HALF_LENGTH),
    ...capArc(ISLAND_STRAIGHT_HALF_LENGTH, 0),
    ...straightSide(-STRAIT_CENTRE_OFFSET, ISLAND_STRAIGHT_HALF_LENGTH, -ISLAND_STRAIGHT_HALF_LENGTH),
    ...capArc(-ISLAND_STRAIGHT_HALF_LENGTH, Math.PI),
  ]
}

const loop = stadiumLoop()

export const kalmarsund: PocketKit = {
  build: () => {},
  flatRadius: 0,
  waterBodies: [
    { points: loop, radii: loop.map(() => STRAIT_HALF_WIDTH), closed: true, widensIntoOpenLand: true },
    {
      points: [
        [-4.86, -22.1],
        [-7.13, -23.34],
      ],
      radii: [1.5, 1.5],
    },
  ],
  places: {},
}
