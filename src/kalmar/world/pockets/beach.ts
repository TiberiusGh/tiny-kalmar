import { Color } from 'three'
import { addPad, frameAt, SAND_LIFT } from '../decor'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addSeaside } from './beach/seaside'

const SAND_COLOR = new Color('#dcc08c')

function build(parts: PocketParts) {
  addPad(parts.details, frameAt([1.5, 0], 1.1, 5.4), SAND_LIFT, SAND_COLOR)
  addSeaside(parts)
}

export const beach: PocketKit = {
  build,
  flatRadius: 7,
  places: {},
  waterBodies: [],
  walkRoutes: [
    [
      [-5.95, 0.65],
      [-2, 0.5],
      [-0.5, 0],
      [0, 0],
    ],
    [
      [-0.7, 5.9],
      [-0.6, 3],
      [-0.5, 0],
      [0, 0],
    ],
    [
      [-5.95, 0.65],
      [-2, 0.5],
      [-0.5, 0],
      [-0.6, 3],
      [-0.7, 5.9],
    ],
  ],
}
