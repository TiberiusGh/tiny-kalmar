import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  MathUtils,
  Matrix4,
  Mesh,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Planet } from '../planet/planet'
import { toonMaterial } from '../render/toonMaterial'
import { landSurfaceAt, surfaceFrame, tangentPerpendicularTo, type LandSurface } from './landSurface'
import { createSeededRandom, randomUnitDirection, type SeededRandom } from './seededRandom'

export interface Footprint {
  position: Vector3
  radius: number
}

interface PropWorld {
  planet: Planet
  random: SeededRandom
  spawnPosition: Vector3
  footprints: Footprint[]
  solidParts: BufferGeometry[]
  foliageParts: BufferGeometry[]
  collisionParts: BufferGeometry[]
}

const WORLD_SEED = 20240611
const SPAWN_CLEAR_RADIUS = 3.5
const MINIMUM_HEIGHT_ABOVE_WATER = 0.4
const MINIMUM_UPWARDNESS = 0.92
const PLACEMENT_ATTEMPTS = 40
const FOLIAGE_SWAY_HEIGHT = 3.5

const wallColors = ['#f2d7b6', '#f4c7c3', '#cfe3d4', '#f6e3a1', '#d6d0ea']
const roofColors = ['#d9776b', '#c6694f', '#7aa6c2', '#b57f5f']
const roundLeafColors = ['#8fc77a', '#6fae6a', '#a8d17c', '#f0b06a']
const pineLeafColors = ['#4f8f6a', '#5e9e6e', '#3f7f62']
const rockColors = ['#a9a6a0', '#8f8c88', '#b8b2a4']
const doorColor = '#8a5a44'
const windowColor = '#bfe6f2'
const chimneyColor = '#b5836b'
const trunkColor = '#8b6544'
const bushColor = '#76b06a'
const lampPoleColor = '#4b4f5a'
const lampGlassColor = '#ffe9a8'
const fenceColor = '#e9dcc3'
const postboxColor = '#d9534f'

function paintedGeometry(geometry: BufferGeometry, color: string, frame: Matrix4) {
  const worldGeometry = geometry.clone().applyMatrix4(frame)
  const flatGeometry = worldGeometry.index ? worldGeometry.toNonIndexed() : worldGeometry
  flatGeometry.deleteAttribute('uv')
  const vertexCount = flatGeometry.getAttribute('position').count
  const colors = new Float32Array(vertexCount * 3)
  const paint = new Color(color)
  for (let vertexIndex = 0; vertexIndex < vertexCount; vertexIndex++) paint.toArray(colors, vertexIndex * 3)
  flatGeometry.setAttribute('color', new BufferAttribute(colors, 3))
  return flatGeometry
}

function swayWeights(geometry: BufferGeometry, frame: Matrix4) {
  const base = new Vector3().setFromMatrixPosition(frame)
  const up = new Vector3().setFromMatrixColumn(frame, 1)
  const positions = geometry.getAttribute('position')
  const vertex = new Vector3()
  const weights = new Float32Array(positions.count)
  for (let vertexIndex = 0; vertexIndex < positions.count; vertexIndex++) {
    vertex.fromBufferAttribute(positions, vertexIndex).sub(base)
    weights[vertexIndex] = MathUtils.clamp(vertex.dot(up) / FOLIAGE_SWAY_HEIGHT, 0, 1)
  }
  return new Float32BufferAttribute(weights, 1)
}

function addSolid(world: PropWorld, geometry: BufferGeometry, color: string, frame: Matrix4) {
  world.solidParts.push(paintedGeometry(geometry, color, frame))
}

function addFoliage(world: PropWorld, geometry: BufferGeometry, color: string, frame: Matrix4) {
  const painted = paintedGeometry(geometry, color, frame)
  painted.setAttribute('sway', swayWeights(painted, frame))
  world.foliageParts.push(painted)
}

function addCollision(world: PropWorld, geometry: BufferGeometry, frame: Matrix4) {
  const worldGeometry = geometry.clone().applyMatrix4(frame)
  const flatGeometry = worldGeometry.index ? worldGeometry.toNonIndexed() : worldGeometry
  const positionOnly = new BufferGeometry()
  positionOnly.setAttribute('position', flatGeometry.getAttribute('position'))
  world.collisionParts.push(positionOnly)
}

function isClear(world: PropWorld, position: Vector3, radius: number) {
  if (position.distanceTo(world.spawnPosition) < SPAWN_CLEAR_RADIUS + radius) return false
  return world.footprints.every((footprint) => position.distanceTo(footprint.position) >= footprint.radius + radius)
}

function findSpot(world: PropWorld, nextDirection: () => Vector3, clearanceRadius: number) {
  for (let attempt = 0; attempt < PLACEMENT_ATTEMPTS; attempt++) {
    const surface = landSurfaceAt(world.planet, nextDirection(), MINIMUM_HEIGHT_ABOVE_WATER)
    if (!surface) continue
    if (surface.upwardness < MINIMUM_UPWARDNESS) continue
    if (!isClear(world, surface.position, clearanceRadius)) continue
    return surface
  }
  return null
}

function registerFootprint(world: PropWorld, surface: LandSurface, radius: number) {
  world.footprints.push({ position: surface.position.clone(), radius })
}

function frameWithYaw(surface: LandSurface, yaw: number, sink: number) {
  const forward = tangentPerpendicularTo(surface.up).applyAxisAngle(surface.up, yaw)
  const sunkPosition = surface.position.clone().addScaledVector(surface.up, -sink)
  return surfaceFrame(sunkPosition, surface.up, forward)
}

function frameFacing(surface: LandSurface, target: Vector3, sink: number) {
  const toTarget = target.clone().sub(surface.position)
  const forward = toTarget.addScaledVector(surface.up, -toTarget.dot(surface.up))
  const sunkPosition = surface.position.clone().addScaledVector(surface.up, -sink)
  return surfaceFrame(sunkPosition, surface.up, forward.normalize())
}

function randomYawFrame(world: PropWorld, surface: LandSurface, sink: number) {
  return frameWithYaw(surface, world.random.range(0, Math.PI * 2), sink)
}

function directionAroundSpawn(world: PropWorld, angle: number, arcDistance: number) {
  const spawn = world.planet.spawnDirection
  const tangent = tangentPerpendicularTo(spawn)
  const bitangent = new Vector3().crossVectors(spawn, tangent)
  const polarAngle = arcDistance / world.planet.radius
  const around = tangent.multiplyScalar(Math.cos(angle)).addScaledVector(bitangent, Math.sin(angle))
  return spawn.clone().multiplyScalar(Math.cos(polarAngle)).addScaledVector(around, Math.sin(polarAngle))
}

function addHouse(world: PropWorld, frame: Matrix4) {
  const { random } = world
  const width = random.range(2.2, 2.8)
  const depth = random.range(2.0, 2.5)
  const height = random.range(1.5, 1.9)
  const roofRadius = width * 0.62
  const roofSquash = 0.75
  const foundationDepth = 0.5

  const bodyGeometry = new BoxGeometry(width, height + foundationDepth, depth).translate(0, (height - foundationDepth) / 2, 0)
  addSolid(world, bodyGeometry, random.pick(wallColors), frame)
  addCollision(world, bodyGeometry, frame)

  const roofGeometry = new CylinderGeometry(roofRadius, roofRadius, depth + 0.3, 3)
    .rotateX(-Math.PI / 2)
    .scale(1, roofSquash, 1)
    .translate(0, height + (roofRadius * roofSquash) / 2, 0)
  addSolid(world, roofGeometry, random.pick(roofColors), frame)

  const doorGeometry = new BoxGeometry(0.5, 1.0, 0.1).translate(0, 0.5, depth / 2 + 0.02)
  addSolid(world, doorGeometry, doorColor, frame)

  for (const side of [-1, 1]) {
    const frontWindow = new BoxGeometry(0.4, 0.4, 0.1).translate(side * width * 0.32, height * 0.6, depth / 2 + 0.02)
    const sideWindow = new BoxGeometry(0.1, 0.4, 0.4).translate(side * (width / 2 + 0.02), height * 0.6, 0)
    addSolid(world, frontWindow, windowColor, frame)
    addSolid(world, sideWindow, windowColor, frame)
  }

  const chimneyGeometry = new BoxGeometry(0.3, 0.8, 0.3).translate(width * 0.22, height + roofRadius * 0.3, -depth * 0.2)
  addSolid(world, chimneyGeometry, chimneyColor, frame)
}

function addLampPost(world: PropWorld, frame: Matrix4) {
  const poleGeometry = new CylinderGeometry(0.05, 0.07, 2.2, 6).translate(0, 1.0, 0)
  addSolid(world, poleGeometry, lampPoleColor, frame)
  addCollision(world, new CylinderGeometry(0.1, 0.1, 2.2, 6).translate(0, 1.0, 0), frame)
  addSolid(world, new CylinderGeometry(0.14, 0.17, 0.2, 6).translate(0, 0.0, 0), lampPoleColor, frame)
  addSolid(world, new IcosahedronGeometry(0.17, 1).translate(0, 2.2, 0), lampGlassColor, frame)
}

function addFenceRun(world: PropWorld, frame: Matrix4) {
  const runLength = 2.8
  const postSpacing = 0.7
  for (let postX = -runLength / 2; postX <= runLength / 2 + 0.01; postX += postSpacing) {
    addSolid(world, new BoxGeometry(0.1, 0.75, 0.1).translate(postX, 0.25, 0), fenceColor, frame)
  }
  addSolid(world, new BoxGeometry(runLength, 0.08, 0.05).translate(0, 0.25, 0), fenceColor, frame)
  addSolid(world, new BoxGeometry(runLength, 0.08, 0.05).translate(0, 0.5, 0), fenceColor, frame)
  addCollision(world, new BoxGeometry(runLength, 0.7, 0.14).translate(0, 0.25, 0), frame)
}

function addPostbox(world: PropWorld, frame: Matrix4) {
  addSolid(world, new CylinderGeometry(0.04, 0.05, 0.9, 6).translate(0, 0.35, 0), lampPoleColor, frame)
  const boxGeometry = new BoxGeometry(0.4, 0.32, 0.28).translate(0, 0.95, 0)
  addSolid(world, boxGeometry, postboxColor, frame)
  addCollision(world, boxGeometry, frame)
}

function addRoundTree(world: PropWorld, frame: Matrix4, crownRadius: number) {
  const { random } = world
  const trunkHeight = random.range(0.8, 1.2)
  const leafColor = random.pick(roundLeafColors)

  const trunkGeometry = new CylinderGeometry(0.1, 0.17, trunkHeight + 0.3, 6).translate(0, (trunkHeight - 0.3) / 2, 0)
  addSolid(world, trunkGeometry, trunkColor, frame)
  addCollision(world, new CylinderGeometry(0.25, 0.25, trunkHeight + 0.3, 6).translate(0, (trunkHeight - 0.3) / 2, 0), frame)

  const mainCrown = new IcosahedronGeometry(crownRadius, 1).scale(1, 0.85, 1).translate(0, trunkHeight + crownRadius * 0.55, 0)
  addFoliage(world, mainCrown, leafColor, frame)
  const sideRadius = crownRadius * 0.62
  const sideCrown = new IcosahedronGeometry(sideRadius, 1).translate(crownRadius * 0.6, trunkHeight + sideRadius * 0.6, crownRadius * 0.2)
  addFoliage(world, sideCrown, leafColor, frame)
}

function addPineTree(world: PropWorld, frame: Matrix4, size: number) {
  const trunkHeight = 0.6
  const leafColor = world.random.pick(pineLeafColors)

  const trunkGeometry = new CylinderGeometry(0.1, 0.15, trunkHeight + 0.3, 6).translate(0, (trunkHeight - 0.3) / 2, 0)
  addSolid(world, trunkGeometry, trunkColor, frame)
  addCollision(world, new CylinderGeometry(0.22, 0.22, trunkHeight + 0.3, 6).translate(0, (trunkHeight - 0.3) / 2, 0), frame)

  for (let tier = 0; tier < 3; tier++) {
    const tierRadius = size * (1 - tier * 0.27)
    const tierHeight = size * 1.1
    const tierBase = trunkHeight + tier * size * 0.6
    const coneGeometry = new ConeGeometry(tierRadius, tierHeight, 7).translate(0, tierBase + tierHeight / 2, 0)
    addFoliage(world, coneGeometry, leafColor, frame)
  }
}

function addRock(world: PropWorld, frame: Matrix4, rockRadius: number) {
  const { random } = world
  const rockGeometry = new IcosahedronGeometry(rockRadius, 0)
    .scale(1, random.range(0.6, 0.9), random.range(0.8, 1.1))
    .rotateY(random.range(0, Math.PI))
    .translate(0, rockRadius * 0.3, 0)
  addSolid(world, rockGeometry, random.pick(rockColors), frame)
  addCollision(world, rockGeometry, frame)
}

function addBush(world: PropWorld, frame: Matrix4, bushRadius: number) {
  const bushGeometry = new IcosahedronGeometry(bushRadius, 1).scale(1, 0.75, 1).translate(0, bushRadius * 0.4, 0)
  addFoliage(world, bushGeometry, bushColor, frame)
}

function buildTown(world: PropWorld) {
  const { random } = world
  const houseCount = random.integer(5, 8)
  const angleStep = (Math.PI * 2) / houseCount

  for (let houseIndex = 0; houseIndex < houseCount; houseIndex++) {
    const baseAngle = houseIndex * angleStep
    const clearance = 2.2
    const surface = findSpot(
      world,
      () => directionAroundSpawn(world, baseAngle + random.range(-0.2, 0.2), random.range(6, 9)),
      clearance,
    )
    if (!surface) continue
    registerFootprint(world, surface, clearance)
    addHouse(world, frameFacing(surface, world.spawnPosition, 0.05))
  }

  const lampCount = random.integer(3, 5)
  for (let lampIndex = 0; lampIndex < lampCount; lampIndex++) {
    const baseAngle = (lampIndex + 0.5) * ((Math.PI * 2) / lampCount)
    const surface = findSpot(world, () => directionAroundSpawn(world, baseAngle + random.range(-0.15, 0.15), random.range(4.4, 5.2)), 0.5)
    if (!surface) continue
    registerFootprint(world, surface, 0.5)
    addLampPost(world, randomYawFrame(world, surface, 0.05))
  }

  const postboxSurface = findSpot(world, () => directionAroundSpawn(world, random.range(0, Math.PI * 2), random.range(4.2, 5)), 0.5)
  if (postboxSurface) {
    registerFootprint(world, postboxSurface, 0.5)
    addPostbox(world, frameFacing(postboxSurface, world.spawnPosition, 0.05))
  }

  const fenceCount = random.integer(3, 5)
  for (let fenceIndex = 0; fenceIndex < fenceCount; fenceIndex++) {
    const baseAngle = (fenceIndex + 0.25) * ((Math.PI * 2) / fenceCount)
    const surface = findSpot(world, () => directionAroundSpawn(world, baseAngle + random.range(-0.2, 0.2), random.range(10.5, 12)), 1.6)
    if (!surface) continue
    registerFootprint(world, surface, 1.6)
    addFenceRun(world, frameFacing(surface, world.spawnPosition, 0.1))
  }
}

function scatterTrees(world: PropWorld) {
  const { random } = world
  const treeCount = random.integer(40, 70)
  for (let treeIndex = 0; treeIndex < treeCount; treeIndex++) {
    const isPine = random.next() < 0.4
    const size = isPine ? random.range(0.8, 1.1) : random.range(0.85, 1.25)
    const clearance = size + 0.3
    const surface = findSpot(world, () => randomUnitDirection(random), clearance)
    if (!surface) continue
    registerFootprint(world, surface, clearance)
    const frame = randomYawFrame(world, surface, 0.15)
    if (isPine) addPineTree(world, frame, size)
    else addRoundTree(world, frame, size)
  }
}

function scatterRocks(world: PropWorld) {
  const rockCount = world.random.integer(18, 28)
  for (let rockIndex = 0; rockIndex < rockCount; rockIndex++) {
    const rockRadius = world.random.range(0.4, 0.9)
    const clearance = rockRadius + 0.3
    const surface = findSpot(world, () => randomUnitDirection(world.random), clearance)
    if (!surface) continue
    registerFootprint(world, surface, clearance)
    addRock(world, randomYawFrame(world, surface, 0.1), rockRadius)
  }
}

function scatterBushes(world: PropWorld) {
  const bushCount = world.random.integer(20, 30)
  for (let bushIndex = 0; bushIndex < bushCount; bushIndex++) {
    const bushRadius = world.random.range(0.35, 0.55)
    const clearance = bushRadius + 0.2
    const surface = findSpot(world, () => randomUnitDirection(world.random), clearance)
    if (!surface) continue
    registerFootprint(world, surface, clearance)
    addBush(world, randomYawFrame(world, surface, 0.05), bushRadius)
  }
}

function foliageMaterial() {
  const material = toonMaterial({ vertexColors: true })
  const swayTime = { value: 0 }

  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uSwayTime = swayTime
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float sway;\nuniform float uSwayTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 swayUp = normalize(position);
        float swayPhase = position.x * 0.35 + position.z * 0.45;
        vec3 swayOffset = vec3(sin(uSwayTime * 0.9 + swayPhase), 0.0, cos(uSwayTime * 0.7 + swayPhase * 1.3)) * 0.05 * sway;
        transformed += swayOffset - swayUp * dot(swayOffset, swayUp);`,
      )
  }

  return { material, swayTime }
}

function solidMesh(world: PropWorld) {
  const mesh = new Mesh(mergeGeometries(world.solidParts), toonMaterial({ vertexColors: true }))
  mesh.name = 'propsSolid'
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function foliageMesh(world: PropWorld, material: ReturnType<typeof foliageMaterial>['material']) {
  const mesh = new Mesh(mergeGeometries(world.foliageParts), material)
  mesh.name = 'propsFoliage'
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

export function createProps(options: { planet: Planet }) {
  const world: PropWorld = {
    planet: options.planet,
    random: createSeededRandom(WORLD_SEED),
    spawnPosition: options.planet.surfacePosition(options.planet.spawnDirection),
    footprints: [],
    solidParts: [],
    foliageParts: [],
    collisionParts: [],
  }

  buildTown(world)
  scatterTrees(world)
  scatterRocks(world)
  scatterBushes(world)

  const { material, swayTime } = foliageMaterial()
  const group = new Group()
  group.name = 'props'
  group.add(solidMesh(world), foliageMesh(world, material))

  function update(frame: { elapsedSeconds: number; characterPosition: Vector3 }) {
    swayTime.value = frame.elapsedSeconds
  }

  return {
    group,
    collisionGeometries: [mergeGeometries(world.collisionParts)],
    footprints: world.footprints,
    update,
  }
}
