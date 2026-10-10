import type { UnitPoint } from '../../sphericalGeometry'
import { greyBoxPocket } from './greyBox'

function circlePoints(radius: number, count: number): UnitPoint[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2
    return [Math.cos(angle) * radius, Math.sin(angle) * radius]
  })
}

const KALMARSUND_RADIUS = 11
const KALMARSUND_HALF_WIDTH = 3.6

export const oland = greyBoxPocket({
  flatRadius: 6.5,
  landmarkHeight: 4,
  places: { Borgholm: [0, 0] },
  waterBodies: [{ points: circlePoints(KALMARSUND_RADIUS, 24), radii: Array(24).fill(KALMARSUND_HALF_WIDTH), closed: true }],
})
