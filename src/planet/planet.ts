import { BufferAttribute, Color, Group, IcosahedronGeometry, Mesh, Vector3, type BufferGeometry } from 'three'
import { toonMaterial } from '../render/toonMaterial'
import { fractalNoise } from './noise'

export interface Planet {
  group: Group
  collisionGeometry: BufferGeometry
  radius: number
  waterRadius: number
  spawnDirection: Vector3
  terrainRadiusAt(direction: Vector3): number
  surfacePosition(direction: Vector3): Vector3
}

const PLANET_RADIUS = 20
const WATER_RADIUS = 19.55
const TERRAIN_AMPLITUDE = 2.4
const SPAWN_DIRECTION = new Vector3(0, 1, 0)
const SPAWN_FLAT_RADIUS = 0.35

const sandColor = new Color('#e8d7a6')
const grassColor = new Color('#7fb069')
const darkGrassColor = new Color('#5f9555')
const rockColor = new Color('#a39b8b')
const snowColor = new Color('#f2efe6')
const waterColor = new Color('#4fa3a5')

function spawnFlattening(direction: Vector3) {
  const angleFromSpawn = direction.angleTo(SPAWN_DIRECTION)
  if (angleFromSpawn > SPAWN_FLAT_RADIUS) return 1
  return angleFromSpawn / SPAWN_FLAT_RADIUS
}

function terrainRadiusAt(direction: Vector3) {
  const continents = fractalNoise(direction.x * 1.4, direction.y * 1.4, direction.z * 1.4, 7, 4)
  const hills = fractalNoise(direction.x * 4, direction.y * 4, direction.z * 4, 19, 3)
  const height = continents * TERRAIN_AMPLITUDE + Math.max(0, hills) * 1.1
  const plateauHeight = 0.6
  const flattening = spawnFlattening(direction)
  return PLANET_RADIUS + plateauHeight * (1 - flattening) + height * flattening
}

function surfacePosition(direction: Vector3) {
  const unitDirection = direction.clone().normalize()
  return unitDirection.multiplyScalar(terrainRadiusAt(unitDirection))
}

function terrainColor(radius: number, upwardness: number, variation: number) {
  if (radius < WATER_RADIUS + 0.3) return sandColor
  if (upwardness < 0.75) return rockColor
  if (radius > PLANET_RADIUS + 2.6) return snowColor
  return variation > 0 ? grassColor : darkGrassColor
}

function displacedTerrainGeometry() {
  const geometry = new IcosahedronGeometry(1, 48)
  const positions = geometry.getAttribute('position')
  const direction = new Vector3()
  for (let index = 0; index < positions.count; index++) {
    direction.fromBufferAttribute(positions, index).normalize()
    direction.multiplyScalar(terrainRadiusAt(direction))
    positions.setXYZ(index, direction.x, direction.y, direction.z)
  }
  geometry.computeVertexNormals()
  paintTerrain(geometry)
  return geometry
}

function paintTerrain(geometry: BufferGeometry) {
  const positions = geometry.getAttribute('position')
  const normals = geometry.getAttribute('normal')
  const colors = new Float32Array(positions.count * 3)
  const faceCenter = new Vector3()
  const faceNormal = new Vector3()
  const vertex = new Vector3()

  for (let faceStart = 0; faceStart < positions.count; faceStart += 3) {
    faceCenter.set(0, 0, 0)
    for (let corner = 0; corner < 3; corner++) faceCenter.add(vertex.fromBufferAttribute(positions, faceStart + corner))
    faceCenter.divideScalar(3)
    faceNormal.fromBufferAttribute(normals, faceStart)
    const upwardness = faceNormal.dot(faceCenter.clone().normalize())
    const variation = fractalNoise(faceCenter.x * 0.5, faceCenter.y * 0.5, faceCenter.z * 0.5, 3, 2)
    const color = terrainColor(faceCenter.length(), upwardness, variation)
    for (let corner = 0; corner < 3; corner++) color.toArray(colors, (faceStart + corner) * 3)
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3))
}

function waterMesh() {
  const geometry = new IcosahedronGeometry(WATER_RADIUS, 24)
  const mesh = new Mesh(geometry, toonMaterial({ color: waterColor }))
  mesh.name = 'water'
  mesh.receiveShadow = true
  return mesh
}

export function createPlanet(): Planet {
  const terrainGeometry = displacedTerrainGeometry()
  const terrain = new Mesh(terrainGeometry, toonMaterial({ vertexColors: true }))
  terrain.name = 'terrain'
  terrain.receiveShadow = true
  terrain.castShadow = true

  const group = new Group()
  group.name = 'planet'
  group.add(terrain, waterMesh())

  return {
    group,
    collisionGeometry: terrainGeometry,
    radius: PLANET_RADIUS,
    waterRadius: WATER_RADIUS,
    spawnDirection: SPAWN_DIRECTION.clone(),
    terrainRadiusAt,
    surfacePosition,
  }
}
