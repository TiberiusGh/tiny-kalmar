import type { OrientedFrame } from '../buildings/orientedFrame'
import type { UnitPoint } from '../sphericalGeometry'

export type PavedArea = { shape: 'frame'; frame: OrientedFrame } | { shape: 'disc'; centre: UnitPoint; radius: number }

let activeCollector: PavedArea[] | null = null

export function withPavedAreas<Result>(collector: PavedArea[], build: () => Result): Result {
  const previousCollector = activeCollector
  activeCollector = collector
  try {
    return build()
  } finally {
    activeCollector = previousCollector
  }
}

export function recordPavedArea(area: PavedArea) {
  activeCollector?.push(area)
}
