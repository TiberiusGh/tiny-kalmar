import { Group, type Vector3 } from 'three'
import { createBuildings } from './buildings'
import { createGround } from './ground'

export function createKalmarTown() {
  const buildings = createBuildings()
  const ground = createGround()

  const group = new Group()
  group.name = 'kalmar-town'
  group.add(...buildings.meshes, ...ground.meshes)

  return {
    group,
    collisionGeometries: [...buildings.collisionGeometries, ...ground.collisionGeometries],
    footprints: buildings.footprints,
    update: (frame: { elapsedSeconds: number; characterPosition: Vector3; characterSpeed: number }) => {
      ground.update(frame)
      buildings.update(frame)
    },
  }
}
