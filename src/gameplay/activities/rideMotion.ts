import type { Vector3 } from 'three'
import { orientationFrom, type CharacterState } from '../../character/controller'

export function smoothedProgress(progress: number) {
  const smooth = progress * progress * (3 - 2 * progress)
  return (progress + smooth) / 2
}

export function placeCharacter(teleport: (target: Vector3) => void, character: CharacterState, position: Vector3, facing: Vector3) {
  const up = position.clone().normalize()
  teleport(position)
  character.position.copy(position)
  character.up.copy(up)
  character.quaternion.copy(orientationFrom(facing, up))
  character.horizontalSpeed = 0
  character.inAir = false
}
