import type { Vector3 } from 'three'
import type { TriangleSoup } from '../buildings/triangleSoup'

export interface BenchSeat {
  position: Vector3
  facing: Vector3
  seatHeight: number
}

const seatsByStructure = new WeakMap<TriangleSoup, BenchSeat[]>()

export function registerBenchSeat(structure: TriangleSoup, seat: BenchSeat) {
  seatsByStructure.set(structure, [...benchSeatsOf(structure), seat])
}

export function benchSeatsOf(structure: TriangleSoup) {
  return seatsByStructure.get(structure) ?? []
}
