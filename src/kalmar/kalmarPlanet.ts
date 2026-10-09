import { Color, Group, IcosahedronGeometry, Mesh, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Planet } from '../planet/planet'
import { toonMaterial } from '../render/toonMaterial'
import { LAND_TOP_RADIUS, SEA_FLOOR_RADIUS, SEA_RADIUS, directionToLocal, localToDirection } from './projection'
import { paintedGeometry } from './meshParts'
import { capGeometry, polygonToUnits } from './sphericalGeometry'
import { isInsidePolygon } from './ground/localGeometry'
import { shoreGeometry } from './ground/shoreline'
import { kalmarWorld, type LocalPoint } from './worldData'

const LAND_COLOR = new Color('#f0e8d4')
const WATER_COLOR = new Color('#4fa3a5')
const CAP_MAX_EDGE = 2.5

export function isLand(point: LocalPoint) {
  return kalmarWorld.land.some((polygon) => isInsidePolygon(point, polygon))
}

function landGeometries() {
  return kalmarWorld.land.flatMap((polygon) => {
    const { outer, holes } = polygonToUnits(polygon)
    const top = paintedGeometry(capGeometry(outer, holes, LAND_TOP_RADIUS, CAP_MAX_EDGE), LAND_COLOR)
    const shores = [outer, ...holes].map((ring) => shoreGeometry(ring, SEA_FLOOR_RADIUS - 0.5, LAND_TOP_RADIUS))
    return [top, ...shores]
  })
}

function seaFloorGeometry() {
  const geometry = new IcosahedronGeometry(SEA_FLOOR_RADIUS, 24)
  geometry.deleteAttribute('uv')
  return geometry
}

function terrainRadiusAt(direction: Vector3) {
  return isLand(directionToLocal(direction)) ? LAND_TOP_RADIUS : SEA_FLOOR_RADIUS
}

function surfacePosition(direction: Vector3) {
  const unitDirection = direction.clone().normalize()
  return unitDirection.multiplyScalar(terrainRadiusAt(unitDirection))
}

export function createKalmarPlanet(): Planet {
  const landGeometry = mergeGeometries(landGeometries())
  const land = new Mesh(landGeometry, toonMaterial({ vertexColors: true }))
  land.name = 'kalmar-land'
  land.receiveShadow = true
  land.castShadow = true

  const water = new Mesh(new IcosahedronGeometry(SEA_RADIUS, 48), toonMaterial({ color: WATER_COLOR }))
  water.name = 'water'
  water.receiveShadow = true

  const group = new Group()
  group.name = 'kalmar-planet'
  group.add(land, water)

  const collisionLand = landGeometry.clone()
  collisionLand.deleteAttribute('color')

  return {
    group,
    collisionGeometry: mergeGeometries([collisionLand, seaFloorGeometry()]),
    radius: SEA_RADIUS,
    waterRadius: SEA_RADIUS,
    spawnDirection: localToDirection(kalmarWorld.spawn),
    terrainRadiusAt,
    surfacePosition,
  }
}
