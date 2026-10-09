import { BufferGeometry, Color, Float32BufferAttribute, Group, IcosahedronGeometry, Mesh, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Planet } from '../planet/planet'
import { toonMaterial } from '../render/toonMaterial'
import { LAND_TOP_RADIUS, SEA_FLOOR_RADIUS, SEA_RADIUS, directionToLocal, localToDirection } from './projection'
import { capGeometry, polygonToUnits, wallGeometry } from './sphericalGeometry'
import { kalmarWorld, type LocalPoint, type LocalRing } from './worldData'

const LAND_COLOR = new Color('#d6ccb4')
const SHORE_COLOR = new Color('#9c9480')
const WATER_COLOR = new Color('#4fa3a5')
const CAP_MAX_EDGE = 2.5
const SHORE_MAX_SEGMENT = 2

export function paintedGeometry(geometry: BufferGeometry, color: Color) {
  const vertexCount = geometry.getAttribute('position').count
  const colors = new Float32Array(vertexCount * 3)
  for (let index = 0; index < vertexCount; index++) color.toArray(colors, index * 3)
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return geometry
}

function isPointInRing(point: LocalPoint, ring: LocalRing) {
  let inside = false
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const [currentX, currentY] = ring[index]
    const [previousX, previousY] = ring[previous]
    const crossesHorizontal = currentY > point[1] !== previousY > point[1]
    if (!crossesHorizontal) continue
    const crossingX = ((previousX - currentX) * (point[1] - currentY)) / (previousY - currentY) + currentX
    if (point[0] < crossingX) inside = !inside
  }
  return inside
}

export function isLand(point: LocalPoint) {
  return kalmarWorld.land.some(([outer, ...holes]) => isPointInRing(point, outer) && !holes.some((hole) => isPointInRing(point, hole)))
}

function landGeometries() {
  return kalmarWorld.land.flatMap((polygon) => {
    const { outer, holes } = polygonToUnits(polygon)
    const top = paintedGeometry(capGeometry(outer, holes, LAND_TOP_RADIUS, CAP_MAX_EDGE), LAND_COLOR)
    const shores = [outer, ...holes].map((ring) =>
      paintedGeometry(wallGeometry(ring, SEA_FLOOR_RADIUS - 0.5, LAND_TOP_RADIUS, SHORE_MAX_SEGMENT), SHORE_COLOR),
    )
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
