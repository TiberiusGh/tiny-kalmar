import { frameAt } from '../../decor'
import { addLane, addSquare } from '../../furniture'
import type { PocketParts } from '../../pocketKit'

const LANE_HALF_WIDTH = 1

export const ENTRANCE_APPROACHES = {
  ovreStaden: [
    [10.9, -1.6],
    [8.5, -1.7],
    [6, -1.2],
    [4.2, -0.6],
    [0, 0],
  ],
  slottet: [
    [3, -10.6],
    [3, -8.5],
    [2.6, -6.5],
    [1.8, -4.8],
    [0.6, -2.5],
    [0, 0],
  ],
  kattrumpan: [
    [-8.8, -6.7],
    [-7.7, -5.8],
    [-6.2, -4.6],
    [-4.4, -3.2],
    [-2, -1.6],
    [0, 0],
  ],
  university: [
    [-10.1, 4.5],
    [-8.2, 4],
    [-6.2, 3],
    [-4.4, 1.8],
    [-2, 0.9],
    [0, 0],
  ],
} as const

const LILLA_TORGET_BRANCH = [
  [2.6, -6.5],
  [4.4, -5.6],
  [6, -5.5],
] as const

export function addStreets(parts: PocketParts) {
  addSquare(parts.details, frameAt([0, 0.5], 4.4, 5.4), 'cobble')
  addSquare(parts.details, frameAt([7, -5.5], 1.8, 1.8), 'flagstone')
  Object.values(ENTRANCE_APPROACHES).forEach((lane) =>
    addLane(
      parts.details,
      lane.map((point) => [...point] as [number, number]),
      LANE_HALF_WIDTH,
      'cobble',
    ),
  )
  addLane(
    parts.details,
    LILLA_TORGET_BRANCH.map((point) => [...point] as [number, number]),
    LANE_HALF_WIDTH,
    'cobble',
  )
}
