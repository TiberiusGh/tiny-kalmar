import { Vector3 } from 'three'

export interface SeededRandom {
  next(): number
  range(minimum: number, maximum: number): number
  integer(minimum: number, maximum: number): number
  pick<T>(items: readonly T[]): T
}

export function createSeededRandom(seed: number): SeededRandom {
  let state = seed >>> 0

  function next() {
    state = (state + 0x6d2b79f5) >>> 0
    let mixed = Math.imul(state ^ (state >>> 15), state | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }

  function range(minimum: number, maximum: number) {
    return minimum + next() * (maximum - minimum)
  }

  function integer(minimum: number, maximum: number) {
    return Math.floor(range(minimum, maximum + 1))
  }

  function pick<T>(items: readonly T[]) {
    return items[Math.floor(next() * items.length)]
  }

  return { next, range, integer, pick }
}

export function randomUnitDirection(random: SeededRandom) {
  const height = random.range(-1, 1)
  const angle = random.range(0, Math.PI * 2)
  const ringRadius = Math.sqrt(1 - height * height)
  return new Vector3(ringRadius * Math.cos(angle), height, ringRadius * Math.sin(angle))
}
