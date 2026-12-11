import { addBench, addLampPost } from '../../decor'
import { addBin } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { addCarousel } from './carousel'

const LAMP_POSITIONS = [
  [-1.0, 2.6],
  [0.95, 1.05],
] as const

export function addFairground(parts: PocketParts) {
  addCarousel(parts)
  for (const position of LAMP_POSITIONS) addLampPost(parts.structure, [...position])
  addBench(parts.structure, [-1.15, 3.4], 90)
  addBin(parts.structure, [-1.0, 4.45])
}
