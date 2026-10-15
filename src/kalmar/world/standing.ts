import type { Vector3 } from 'three'
import type { Collider } from '../../physics/collider'
import { LAND_TOP_RADIUS } from '../projection'

const PROBE_ABOVE_LAND = 0.9
const PROBE_BELOW_GROUND = 0.6

export function standingPositionOn(collider: Collider, groundAt: (direction: Vector3) => Vector3, direction: Vector3) {
  const ground = groundAt(direction)
  const up = ground.clone().normalize()
  const probeRadius = Math.max(ground.length(), LAND_TOP_RADIUS) + PROBE_ABOVE_LAND
  const probeStart = up.clone().multiplyScalar(probeRadius)
  const hit = collider.raycastFirst(probeStart, up.clone().negate(), probeRadius - ground.length() + PROBE_BELOW_GROUND)
  return hit ? hit.point : ground
}
