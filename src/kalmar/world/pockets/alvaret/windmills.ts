import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'
import type { Color } from 'three'
import { addPostWindmill, TAR_BLACK, WEATHERED_GREY } from './windmill'

interface PostMill {
  base: UnitPoint
  sailAngle: number
  bodyColor: Color
}

export const POST_MILLS: PostMill[] = [
  { base: [-3.5, -3], sailAngle: 0.4, bodyColor: TAR_BLACK },
  { base: [-3.5, 0], sailAngle: 1.1, bodyColor: WEATHERED_GREY },
  { base: [-3.4, 3], sailAngle: 0.8, bodyColor: TAR_BLACK },
]

export function addWindmillRow(parts: PocketParts) {
  for (const mill of POST_MILLS) addPostWindmill(parts.structure, mill.base, mill.sailAngle, mill.bodyColor)
}
