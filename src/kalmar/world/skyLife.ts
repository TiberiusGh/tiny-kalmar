import type { FlockDefinition } from '../../world/birds'
import { globeDirection } from './globe'
import { pockets, type PocketId } from './layout'

const FLOCK_SPOTS: { pocket: PocketId; kind: FlockDefinition['kind']; count: number; radius: number; height: number }[] = [
  { pocket: 'kattrumpan', kind: 'gull', count: 5, radius: 5, height: 5.5 },
  { pocket: 'university', kind: 'gull', count: 3, radius: 4, height: 6 },
  { pocket: 'olandsbron', kind: 'gull', count: 4, radius: 6, height: 5 },
  { pocket: 'badet', kind: 'gull', count: 3, radius: 4, height: 4.5 },
  { pocket: 'slottet', kind: 'small', count: 6, radius: 3, height: 4 },
  { pocket: 'malmen', kind: 'small', count: 5, radius: 2.5, height: 3.5 },
  { pocket: 'alvaret', kind: 'small', count: 5, radius: 3, height: 3.5 },
]

export function kalmarFlocks(): FlockDefinition[] {
  return FLOCK_SPOTS.map((spot) => ({
    centre: globeDirection(pockets[spot.pocket]),
    radius: spot.radius,
    height: spot.height,
    count: spot.count,
    kind: spot.kind,
  }))
}
