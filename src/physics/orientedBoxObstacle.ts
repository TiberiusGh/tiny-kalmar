import { Matrix4, Vector3 } from 'three'

export interface Obstacle {
  pushOut(feet: Vector3, radius: number, height: number): Vector3
}

export interface OrientedBox {
  matrixWorld: () => Matrix4
  halfAlong: number
  halfAcross: number
  bottom: number
  top: number
  isSolid: () => boolean
}

function clamp(value: number, limit: number) {
  return Math.min(limit, Math.max(-limit, value))
}

function exitFromInside(local: Vector3, box: OrientedBox, radius: number) {
  const exits = [
    new Vector3(box.halfAlong + radius - local.x, 0, 0),
    new Vector3(-box.halfAlong - radius - local.x, 0, 0),
    new Vector3(0, 0, box.halfAcross + radius - local.z),
    new Vector3(0, 0, -box.halfAcross - radius - local.z),
  ]
  return exits.reduce((shortest, exit) => (exit.lengthSq() < shortest.lengthSq() ? exit : shortest))
}

function localPushOut(local: Vector3, box: OrientedBox, radius: number) {
  const gap = new Vector3(local.x - clamp(local.x, box.halfAlong), 0, local.z - clamp(local.z, box.halfAcross))
  if (gap.lengthSq() < 1e-10) return exitFromInside(local, box, radius)
  const distance = gap.length()
  if (distance >= radius) return new Vector3()
  return gap.multiplyScalar((radius - distance) / distance)
}

export function orientedBoxObstacle(box: OrientedBox): Obstacle {
  return {
    pushOut(feet, radius, height) {
      if (!box.isSolid()) return new Vector3()
      const matrixWorld = box.matrixWorld()
      const local = feet.clone().applyMatrix4(matrixWorld.clone().invert())
      if (local.y + height < box.bottom || local.y > box.top) return new Vector3()
      return localPushOut(local, box, radius).applyMatrix4(new Matrix4().extractRotation(matrixWorld))
    },
  }
}
