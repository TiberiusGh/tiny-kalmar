import { MathUtils } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'

export const BRIDGE_HALF_LENGTH = 6.2
export const DECK_HALF_WIDTH = 1.2
export const GIRDER_THICKNESS = 0.45
const SUMMIT_HALF_LENGTH = 0.6
const SUMMIT_HEIGHT = 2.5
const FOOT_HEIGHT = 0.04
const LINEAR_SHARE = 0.7
const SEGMENT_LENGTH = 0.4

function easedClimb(progress: number) {
  return LINEAR_SHARE * progress + (1 - LINEAR_SHARE) * MathUtils.smoothstep(progress, 0, 1)
}

export function deckHeightAt(point: UnitPoint) {
  const distance = Math.abs(point[1])
  if (distance <= SUMMIT_HALF_LENGTH) return FOOT_HEIGHT + SUMMIT_HEIGHT
  const progress = (BRIDGE_HALF_LENGTH - distance) / (BRIDGE_HALF_LENGTH - SUMMIT_HALF_LENGTH)
  return FOOT_HEIGHT + SUMMIT_HEIGHT * easedClimb(Math.max(0, progress))
}

export function girderBottomAt(point: UnitPoint) {
  return deckHeightAt(point) - GIRDER_THICKNESS
}

export function bridgeStations(): number[] {
  const count = Math.round((BRIDGE_HALF_LENGTH * 2) / SEGMENT_LENGTH)
  return Array.from({ length: count + 1 }, (_, step) => -BRIDGE_HALF_LENGTH + (step / count) * BRIDGE_HALF_LENGTH * 2)
}
