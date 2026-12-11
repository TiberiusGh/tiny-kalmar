import type { UnitPoint } from '../../../sphericalGeometry'

export interface SheepPasture {
  centre: UnitPoint
  halfEast: number
  halfNorth: number
  sheepStarts: UnitPoint[]
}

export const SHEEP_PASTURES: SheepPasture[] = [
  {
    centre: [-1.1, 2.5],
    halfEast: 1.4,
    halfNorth: 1.5,
    sheepStarts: [
      [-1.9, 1.9],
      [-0.9, 2.3],
      [-1.6, 3.1],
      [-0.8, 3.4],
    ],
  },
  {
    centre: [1.2, -2.7],
    halfEast: 1,
    halfNorth: 1.4,
    sheepStarts: [
      [1.1, -2],
      [1.6, -2.9],
      [1.1, -3.5],
    ],
  },
]
