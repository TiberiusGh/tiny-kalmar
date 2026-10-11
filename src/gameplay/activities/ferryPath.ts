import { Quaternion, Vector3 } from 'three'

const SAILING_LIFT = 3

function smoothstep(progress: number) {
  return progress * progress * (3 - 2 * progress)
}

export function ferryPosition(start: Vector3, end: Vector3, progress: number) {
  const eased = smoothstep(progress)
  const fullTurn = new Quaternion().setFromUnitVectors(start.clone().normalize(), end.clone().normalize())
  const turn = new Quaternion().slerp(fullTurn, eased)
  const radius = start.length() + (end.length() - start.length()) * eased + Math.sin(Math.PI * progress) * SAILING_LIFT
  return start.clone().normalize().applyQuaternion(turn).multiplyScalar(radius)
}
