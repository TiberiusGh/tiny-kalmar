import { MathUtils } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'

export const BRIDGE_HALF_LENGTH = 6.4
export const ISLAND_DECK_START = -3
export const DECK_HALF_WIDTH = 1.2
export const RAIL_HEIGHT = 0.45
export const GIRDER_THICKNESS = 0.26
export const WATER_SPAN_START = -2.9
export const WATER_SPAN_END = 3.1
const RAMP_START = -1.4
const RAMP_END = 5.9
const SUMMIT_START = 2.2
const SUMMIT_END = 3.2
const SUMMIT_HEIGHT = 1.4
const FOOT_HEIGHT = 0.08
const LINEAR_SHARE = 0.7
const SEGMENT_LENGTH = 0.4

function easedClimb(progress: number) {
  return LINEAR_SHARE * progress + (1 - LINEAR_SHARE) * MathUtils.smoothstep(progress, 0, 1)
}

export function deckHeightAt(point: UnitPoint) {
  const along = point[1]
  if (along <= RAMP_START || along >= RAMP_END) return FOOT_HEIGHT
  if (along >= SUMMIT_START && along <= SUMMIT_END) return FOOT_HEIGHT + SUMMIT_HEIGHT
  if (along < SUMMIT_START) return FOOT_HEIGHT + SUMMIT_HEIGHT * easedClimb((along - RAMP_START) / (SUMMIT_START - RAMP_START))
  return FOOT_HEIGHT + SUMMIT_HEIGHT * easedClimb((RAMP_END - along) / (RAMP_END - SUMMIT_END))
}

export function girderBottomAt(point: UnitPoint) {
  return deckHeightAt(point) - GIRDER_THICKNESS
}

export function bridgeStations(): number[] {
  const length = BRIDGE_HALF_LENGTH - ISLAND_DECK_START
  const count = Math.round(length / SEGMENT_LENGTH)
  return Array.from({ length: count + 1 }, (_, step) => ISLAND_DECK_START + (step / count) * length)
}
