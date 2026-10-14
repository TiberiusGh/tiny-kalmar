import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'
import { addPostWindmill, TAR_BLACK } from './windmill'

interface PostMill {
  base: UnitPoint
  sailAngle: number
}

export const POST_MILLS: PostMill[] = [
  { base: [-3.5, -3], sailAngle: 0.4 },
  { base: [-3.5, 0], sailAngle: 1.1 },
  { base: [-3.4, 3], sailAngle: 0.8 },
]

export function addWindmillRow(parts: PocketParts) {
  for (const mill of POST_MILLS) addPostWindmill(parts.structure, mill.base, mill.sailAngle, TAR_BLACK)
}
