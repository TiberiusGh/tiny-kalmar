import type { Vector3 } from 'three'
import { groundPoint, isPaved, nearbyGrounds } from '../../src/kalmar/world/groundCover'
import { testWorld, type BuiltPocket } from './worldFixture'

export function nearbyPockets(direction: Vector3) {
  return nearbyGrounds(direction, testWorld().builtPockets)
}

export function pocketPoint(built: BuiltPocket, direction: Vector3) {
  return groundPoint(built, direction)
}

export function pavedPocketAt(direction: Vector3) {
  return nearbyPockets(direction).find((built) => isPaved(built, direction))
}
