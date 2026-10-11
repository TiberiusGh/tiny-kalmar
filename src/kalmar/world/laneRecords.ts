import type { UnitPoint } from '../sphericalGeometry'
import type { PavingStyle } from './furniture'

export interface LaneRecord {
  points: UnitPoint[]
  halfWidth: number
  style: PavingStyle
}

let activeCollector: LaneRecord[] | null = null

export function withLaneRecords<Result>(collector: LaneRecord[], build: () => Result): Result {
  const previousCollector = activeCollector
  activeCollector = collector
  try {
    return build()
  } finally {
    activeCollector = previousCollector
  }
}

export function recordLane(lane: LaneRecord) {
  activeCollector?.push(lane)
}
