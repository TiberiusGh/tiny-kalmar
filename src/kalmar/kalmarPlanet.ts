import { Group, Mesh, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Planet } from '../planet/planet'
import { toonMaterial } from '../render/toonMaterial'
import { LAND_TOP_RADIUS, SEA_FLOOR_RADIUS, SEA_RADIUS, localToDirection } from './projection'
import { paintedGeometry, withoutColors } from './meshParts'
import { capGeometry, polygonToUnits } from './sphericalGeometry'
import { farsideWaterSurfaceGeometries } from './farside/waterMeshes'
import { groundGeometry, TOWN_GROUND_COLOR } from './ground/groundMesh'
import { shoreGeometry } from './ground/shoreline'
import { terrainRadiusAt } from './ground/terrain'
import { kalmarWorld } from './worldData'

const WATER_COLOR = '#4fa3a5'
const CAP_MAX_EDGE = 2

function townSlabGeometries() {
  return kalmarWorld.land.flatMap((polygon) => {
    const { outer, holes } = polygonToUnits(polygon)
    const top = paintedGeometry(capGeometry(outer, holes, LAND_TOP_RADIUS, CAP_MAX_EDGE), TOWN_GROUND_COLOR)
    const shores = [outer, ...holes].map((ring) => shoreGeometry(ring, SEA_FLOOR_RADIUS - 0.5, LAND_TOP_RADIUS))
    return [top, ...shores]
  })
}

function waterSurfaceGeometry() {
  const townWater = kalmarWorld.water.map((polygon) => {
    const { outer, holes } = polygonToUnits(polygon)
    return capGeometry(outer, holes, SEA_RADIUS, CAP_MAX_EDGE)
  })
  return mergeGeometries([...townWater, ...farsideWaterSurfaceGeometries()])
}

function surfacePosition(direction: Vector3) {
  const unitDirection = direction.clone().normalize()
  return unitDirection.multiplyScalar(terrainRadiusAt(unitDirection))
}

export function createKalmarPlanet(): Planet {
  const slabGeometry = mergeGeometries(townSlabGeometries())
  const townSlab = new Mesh(slabGeometry, toonMaterial({ vertexColors: true }))
  townSlab.name = 'kalmar-land'
  townSlab.receiveShadow = true
  townSlab.castShadow = true

  const groundWithColors = groundGeometry()
  const ground = new Mesh(groundWithColors, toonMaterial({ vertexColors: true }))
  ground.name = 'kalmar-ground'
  ground.receiveShadow = true

  const water = new Mesh(waterSurfaceGeometry(), toonMaterial({ color: WATER_COLOR }))
  water.name = 'water'
  water.receiveShadow = true

  const group = new Group()
  group.name = 'kalmar-planet'
  group.add(ground, townSlab, water)

  return {
    group,
    collisionGeometry: mergeGeometries(withoutColors([slabGeometry, groundWithColors])),
    radius: SEA_RADIUS,
    waterRadius: SEA_RADIUS,
    spawnDirection: localToDirection(kalmarWorld.spawn),
    terrainRadiusAt,
    surfacePosition,
  }
}
