import { Group, type Vector3 } from 'three'
import { createBuildings } from './buildings'
import { createCity } from './city/city'
import { createGround } from './ground'

export function createKalmarTown() {
  const buildings = createBuildings()
  const city = createCity()
  const ground = createGround(city.grassRoots)

  const group = new Group()
  group.name = 'kalmar-town'
  group.add(...buildings.meshes, ...city.meshes, ...ground.meshes)

  return {
    group,
    collisionGeometries: [...buildings.collisionGeometries, ...city.collisionGeometries, ...ground.collisionGeometries],
    footprints: [...buildings.footprints, ...city.footprints],
    update: (frame: { elapsedSeconds: number; characterPosition: Vector3; characterSpeed: number }) => {
      ground.update(frame)
      buildings.update(frame)
      city.update(frame.characterPosition)
    },
  }
}
