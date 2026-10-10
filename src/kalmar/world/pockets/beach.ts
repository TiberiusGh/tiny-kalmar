import { Color } from 'three'
import { addPad, frameAt, SAND_LIFT } from '../decor'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addSeaside } from './beach/seaside'

const SAND_COLOR = new Color('#dcc08c')

function build(parts: PocketParts) {
  addPad(parts.details, frameAt([2.3, 0], 1.7, 5.4), SAND_LIFT, SAND_COLOR)
  addSeaside(parts)
}

export const beach: PocketKit = {
  build,
  flatRadius: 7,
  places: {},
  waterBodies: [{ points: [[9, -7], [9, 0], [9, 7]], radii: [5.6, 5.6, 5.6] }],
  walkRoutes: [
    [[-0.1, -5.9], [-0.3, -3], [-0.5, 0], [0, 0]],
    [[-0.7, 5.9], [-0.6, 3], [-0.5, 0], [0, 0]],
    [[-0.1, -5.9], [-0.3, -3], [-0.5, 0], [-0.6, 3], [-0.7, 5.9]],
  ],
}
