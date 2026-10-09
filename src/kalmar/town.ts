import { Group, type Vector3 } from 'three'
import { createBuildings } from './buildings'
import { createFarside } from './farside/farside'
import { createGround } from './ground'

export function createKalmarTown() {
  const buildings = createBuildings()
  const farside = createFarside()
  const ground = createGround(farside.grassRoots)

  const group = new Group()
  group.name = 'kalmar-town'
  group.add(...buildings.meshes, ...farside.meshes, ...ground.meshes)

  return {
    group,
    collisionGeometries: [...buildings.collisionGeometries, ...farside.collisionGeometries, ...ground.collisionGeometries],
    footprints: [...buildings.footprints, ...farside.footprints],
    update: (frame: { elapsedSeconds: number; characterPosition: Vector3; characterSpeed: number }) => {
      ground.update(frame)
      buildings.update(frame)
      farside.update(frame.characterPosition)
    },
  }
}
