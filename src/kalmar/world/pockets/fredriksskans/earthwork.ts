import { Color } from 'three'
import { constantHeight, flatCap, prism, wallBand } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'

const TIP_COUNT = 5
const FIRST_TIP_DEGREES = 18
const TIER_HEIGHT = 0.2
const SINK_DEPTH = 0.1
const GRASS_COLOR = new Color('#6fa64a')
const SLOPE_COLOR = new Color('#5c8f3e')
const CANNON_COLOR = new Color('#3f4448')
const CARRIAGE_COLOR = new Color('#7b5a3c')

interface StarTier {
  tipRadius: number
  valleyRadius: number
}

export const TIERS: StarTier[] = [
  { tipRadius: 5.6, valleyRadius: 4.4 },
  { tipRadius: 5, valleyRadius: 3.9 },
  { tipRadius: 4.4, valleyRadius: 3.4 },
]
export const TOP_HEIGHT = TIERS.length * TIER_HEIGHT

function polar(radius: number, angleDegrees: number): UnitPoint {
  const angle = (angleDegrees * Math.PI) / 180
  return [Math.cos(angle) * radius, Math.sin(angle) * radius]
}

function starRing(tier: StarTier): UnitPoint[] {
  const halfStepDegrees = 180 / TIP_COUNT
  return Array.from({ length: TIP_COUNT * 2 }, (_, corner): UnitPoint => {
    const angleDegrees = FIRST_TIP_DEGREES + corner * halfStepDegrees
    return polar(corner % 2 === 0 ? tier.tipRadius : tier.valleyRadius, angleDegrees)
  })
}

export function valleyAngleDegrees(valleyIndex: number) {
  return FIRST_TIP_DEGREES + 180 / TIP_COUNT + valleyIndex * (360 / TIP_COUNT)
}

export function tipPoint(tipIndex: number, radius: number): UnitPoint {
  return polar(radius, FIRST_TIP_DEGREES + tipIndex * (360 / TIP_COUNT))
}

export function addEarthwork(structure: TriangleSoup) {
  TIERS.forEach((tier, index) => {
    const ring = starRing(tier)
    const topHeight = (index + 1) * TIER_HEIGHT
    wallBand(structure, ring, constantHeight(-SINK_DEPTH), constantHeight(topHeight), SLOPE_COLOR)
    flatCap(structure, ring, topHeight, GRASS_COLOR)
  })
}

export function addCannon(structure: TriangleSoup, tipIndex: number) {
  const base = tipPoint(tipIndex, TIERS[2].tipRadius - 0.8)
  const headingDegrees = FIRST_TIP_DEGREES + tipIndex * (360 / TIP_COUNT)
  prism(structure, frameAt(base, 0.3, 0.2, headingDegrees), TOP_HEIGHT - SINK_DEPTH, TOP_HEIGHT + 0.12, CARRIAGE_COLOR, CARRIAGE_COLOR)
  prism(structure, frameAt(base, 0.4, 0.07, headingDegrees), TOP_HEIGHT + 0.08, TOP_HEIGHT + 0.26, CANNON_COLOR, CANNON_COLOR)
}
