import type { UnitPoint } from '../../sphericalGeometry'
import { addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addAlvarMeadow } from './oland/alvar'
import { addBorgholmRuin } from './oland/borgholm'
import { addPostWindmill } from './oland/windmill'

const KALMARSUND_RADIUS = 11
const KALMARSUND_HALF_WIDTH = 3.6
const KALMARSUND_POINT_COUNT = 24
const WINDMILLS: { base: UnitPoint; sailAngle: number }[] = [
  { base: [-4.8, -3.9], sailAngle: 0.4 },
  { base: [-4.4, -1.3], sailAngle: 1.1 },
  { base: [-4.8, 1.3], sailAngle: 0.15 },
  { base: [-4.4, 3.9], sailAngle: 0.8 },
]
const LANES: UnitPoint[][] = [
  [[0, -5.4], [0, -4.1], [1.2, -3.9]],
  [[0, -4.1], [-1.4, -3], [-1.6, -2.4], [-2.9, -0.4], [-3.5, 1.2]],
]

function ringPoints(): UnitPoint[] {
  return Array.from({ length: KALMARSUND_POINT_COUNT }, (_, index) => {
    const angle = (index / KALMARSUND_POINT_COUNT) * Math.PI * 2
    return [Math.cos(angle) * KALMARSUND_RADIUS, Math.sin(angle) * KALMARSUND_RADIUS]
  })
}

function build(parts: PocketParts) {
  for (const lane of LANES) addLane(parts.details, lane, 0.5, 'gravel')
  addAlvarMeadow(parts)
  addBorgholmRuin(parts)
  for (const windmill of WINDMILLS) addPostWindmill(parts.structure, windmill.base, windmill.sailAngle)
}

export const oland: PocketKit = {
  build,
  flatRadius: 6.5,
  places: { Borgholm: [-1.6, -2.4] },
  waterBodies: [{ points: ringPoints(), radii: Array(KALMARSUND_POINT_COUNT).fill(KALMARSUND_HALF_WIDTH), closed: true }],
}
