export const STROKES_PER_SECOND = 0.7
const DRIVE_FRACTION = 0.45
const BLADE_EDGE_FRACTION = 0.07

export interface RowStroke {
  pull: number
  bladeDip: number
}

function smoothstep(fraction: number) {
  const clamped = Math.min(1, Math.max(0, fraction))
  return clamped * clamped * (3 - 2 * clamped)
}

function pullAt(cycle: number) {
  if (cycle < DRIVE_FRACTION) return smoothstep(cycle / DRIVE_FRACTION)
  return 1 - smoothstep((cycle - DRIVE_FRACTION) / (1 - DRIVE_FRACTION))
}

function bladeDipAt(cycle: number) {
  if (cycle < DRIVE_FRACTION) return smoothstep(cycle / BLADE_EDGE_FRACTION)
  return smoothstep(1 - (cycle - DRIVE_FRACTION) / BLADE_EDGE_FRACTION)
}

export function rowStrokeAt(elapsedSeconds: number): RowStroke {
  const cycle = (elapsedSeconds * STROKES_PER_SECOND) % 1
  return { pull: pullAt(cycle), bladeDip: bladeDipAt(cycle) }
}
