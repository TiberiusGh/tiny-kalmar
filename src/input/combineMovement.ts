import type { MovementInput } from './keyboard'

export function combineMovement(first: MovementInput, second: MovementInput): MovementInput {
  const right = first.right + second.right
  const forward = first.forward + second.forward
  const length = Math.hypot(right, forward)
  const scale = length > 1 ? 1 / length : 1
  return {
    right: right * scale,
    forward: forward * scale,
    sprint: first.sprint || second.sprint,
    jumpRequested: first.jumpRequested || second.jumpRequested,
  }
}
