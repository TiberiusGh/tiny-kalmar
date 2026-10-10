import type { Color } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'
import { addDutchMill, addPostWindmill, FALU_RED, TAR_BLACK } from './windmill'

interface PostMill {
  base: UnitPoint
  sailAngle: number
  bodyColor: Color
}

const POST_MILLS: PostMill[] = [
  { base: [-3.5, -3], sailAngle: 0.4, bodyColor: TAR_BLACK },
  { base: [-3.5, 0], sailAngle: 1.1, bodyColor: FALU_RED },
]
const DUTCH_MILL: { base: UnitPoint; sailAngle: number } = { base: [-3.4, 3], sailAngle: 0.8 }

export function addWindmillRow(parts: PocketParts) {
  for (const mill of POST_MILLS) addPostWindmill(parts.structure, mill.base, mill.sailAngle, mill.bodyColor)
  addDutchMill(parts.structure, DUTCH_MILL.base, DUTCH_MILL.sailAngle)
}
