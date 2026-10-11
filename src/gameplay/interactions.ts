import type { Vector3 } from 'three'
import type { Localized } from '../i18n'

export interface InteractionPoint {
  position: Vector3
  radius: number
  label: Localized
  onActivate(): void
}

export function nearestInteractionInRange(points: InteractionPoint[], playerPosition: Vector3) {
  let nearest: InteractionPoint | undefined
  let nearestDistance = Infinity
  for (const point of points) {
    const distance = point.position.distanceTo(playerPosition)
    if (distance > point.radius) continue
    if (distance >= nearestDistance) continue
    nearest = point
    nearestDistance = distance
  }
  return nearest
}

export function chooseInteraction(options: { points: InteractionPoint[]; playerPosition: Vector3; canTalkToNpc: boolean }) {
  if (options.canTalkToNpc) return undefined
  return nearestInteractionInRange(options.points, options.playerPosition)
}
