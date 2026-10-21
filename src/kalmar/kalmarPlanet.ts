import { Group, Mesh, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Planet } from '../planet/planet'
import { toonMaterial } from '../render/toonMaterial'
import { withoutColors } from './meshParts'
import { SEA_RADIUS } from './projection'
import { groundGeometry } from './world/groundMesh'
import { placeDirection } from './world/places'
import { terrainRadiusAt } from './world/terrain'
import { waterSurfaceGeometries } from './world/waterMeshes'

const WATER_COLOR = '#4fa3a5'
const SPAWN_PLACE = 'Stortorget'
const SPAWN_OFFSET: [number, number] = [0, -3]

function surfacePosition(direction: Vector3) {
  const unitDirection = direction.clone().normalize()
  return unitDirection.multiplyScalar(terrainRadiusAt(unitDirection))
}

export function createKalmarPlanet(): Planet {
  const groundWithColors = groundGeometry()
  const ground = new Mesh(groundWithColors, toonMaterial({ vertexColors: true, variation: 'ground' }))
  ground.name = 'ground'
  ground.receiveShadow = true

  const water = new Mesh(mergeGeometries(waterSurfaceGeometries()), toonMaterial({ color: WATER_COLOR, variation: 'water' }))
  water.name = 'water'
  water.receiveShadow = true

  const group = new Group()
  group.name = 'kalmar-planet'
  group.add(ground, water)

  return {
    group,
    collisionGeometry: withoutColors([groundWithColors])[0],
    radius: SEA_RADIUS,
    waterRadius: SEA_RADIUS,
    spawnDirection: placeDirection(SPAWN_PLACE, SPAWN_OFFSET),
    terrainRadiusAt,
    surfacePosition,
  }
}
