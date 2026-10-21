import { addBench, addLampPost } from '../../decor'
import { addBin } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { addCarousel } from './carousel'
import { addKiosks } from './kiosks'

const LAMP_POSITIONS = [[-0.9, 1.0], [1.05, 1.05], [4.4, 2.4]] as const
const BIN_POSITIONS = [[2.95, 1.5], [0.95, 1.7]] as const

export function addFairground(parts: PocketParts) {
  addCarousel(parts)
  addKiosks(parts)
  for (const position of LAMP_POSITIONS) addLampPost(parts.structure, [...position])
  for (const position of BIN_POSITIONS) addBin(parts.structure, [...position])
  addBench(parts.structure, [-1.05, -1.2], 90)
}
