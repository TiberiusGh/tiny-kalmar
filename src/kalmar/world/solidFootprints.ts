import type { OrientedFrame } from '../buildings/orientedFrame'

export interface SolidFootprint {
  kind: string
  frame: OrientedFrame
}

let activeCollector: SolidFootprint[] | null = null

export function withSolidFootprints<Result>(collector: SolidFootprint[], build: () => Result): Result {
  const previousCollector = activeCollector
  activeCollector = collector
  try {
    return build()
  } finally {
    activeCollector = previousCollector
  }
}

export function recordSolid(kind: string, frame: OrientedFrame) {
  activeCollector?.push({ kind, frame })
}
