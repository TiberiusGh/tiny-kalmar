import { GRASS_SEASON_FRAGMENT, SEASON_DECLARATION, seasonUniforms } from '../render/season'
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  MathUtils,
  Mesh,
  Sphere,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import { toonMaterial } from '../render/toonMaterial'
import { createSeededRandom, type SeededRandom } from './seededRandom'

export interface GrassRoot {
  position: Vector3
  up: Vector3
}

interface GrassBlade {
  root: Vector3
  up: Vector3
  random: [number, number, number, number]
}

interface GrassPatch {
  mesh: Mesh
  boundingSphere: Sphere
}

const GRASS_SEED = 7771
const PATCH_CELL_SIZE = 8
const BLADE_WIDTH = 0.07
const BLADE_HEIGHT = 0.3
const BLADE_SEGMENTS = 4
const BLADE_CURVE = 0.09
const BLADES_PER_ROOT = 3
const BLADE_SPREAD = 0.07
const VISIBLE_DISTANCE = 22
const SPRINT_SPEED = 4.5
const MINIMUM_PUSH_RADIUS = 0.5
const MAXIMUM_PUSH_RADIUS = 1.2
const MAXIMUM_PUSH_STRENGTH = 0.3

function tangentOffset(up: Vector3, random: SeededRandom) {
  const helper = Math.abs(up.y) < 0.95 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0)
  const right = new Vector3().crossVectors(helper, up).normalize()
  const forward = new Vector3().crossVectors(up, right)
  const angle = random.next() * Math.PI * 2
  const distance = Math.sqrt(random.next()) * BLADE_SPREAD
  return right.multiplyScalar(Math.cos(angle) * distance).addScaledVector(forward, Math.sin(angle) * distance)
}

function bladesFromRoots(roots: GrassRoot[], random: SeededRandom): GrassBlade[] {
  return roots.flatMap((grassRoot) =>
    Array.from({ length: BLADES_PER_ROOT }, (): GrassBlade => ({
      root: grassRoot.position.clone().add(tangentOffset(grassRoot.up, random)),
      up: grassRoot.up,
      random: [random.next(), random.next(), random.next(), random.next()],
    })),
  )
}

function cellKey(position: Vector3) {
  const cellX = Math.floor(position.x / PATCH_CELL_SIZE)
  const cellY = Math.floor(position.y / PATCH_CELL_SIZE)
  const cellZ = Math.floor(position.z / PATCH_CELL_SIZE)
  return `${cellX},${cellY},${cellZ}`
}

function groupBladesIntoPatches(blades: GrassBlade[]) {
  const bladesPerCell = new Map<string, GrassBlade[]>()
  for (const blade of blades) {
    const key = cellKey(blade.root)
    const cellBlades = bladesPerCell.get(key) ?? []
    cellBlades.push(blade)
    bladesPerCell.set(key, cellBlades)
  }
  return [...bladesPerCell.values()]
}

function boundingSphereOf(blades: GrassBlade[]) {
  const center = new Vector3()
  for (const blade of blades) center.add(blade.root)
  center.divideScalar(blades.length)
  const farthestRootDistance = Math.max(...blades.map((blade) => blade.root.distanceTo(center)))
  return new Sphere(center, farthestRootDistance + BLADE_HEIGHT * 1.5)
}

function bladeRowWidth(heightShare: number) {
  return BLADE_WIDTH * (1 - heightShare) ** 0.8
}

function taperedBladeGeometry() {
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  for (let row = 0; row <= BLADE_SEGMENTS; row++) {
    const heightShare = row / BLADE_SEGMENTS
    const halfWidth = bladeRowWidth(heightShare) / 2
    const forwardBend = BLADE_CURVE * heightShare * heightShare
    positions.push(-halfWidth, heightShare * BLADE_HEIGHT, forwardBend, halfWidth, heightShare * BLADE_HEIGHT, forwardBend)
    uvs.push(0, heightShare, 1, heightShare)
    if (row === BLADE_SEGMENTS) continue
    const left = row * 2
    indices.push(left, left + 1, left + 2, left + 1, left + 3, left + 2)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function patchGeometry(blades: GrassBlade[], quad: BufferGeometry) {
  const geometry = new InstancedBufferGeometry()
  geometry.index = quad.index
  geometry.setAttribute('position', quad.getAttribute('position'))
  geometry.setAttribute('normal', quad.getAttribute('normal'))
  geometry.setAttribute('uv', quad.getAttribute('uv'))

  const roots = new Float32Array(blades.length * 3)
  const ups = new Float32Array(blades.length * 3)
  const randoms = new Float32Array(blades.length * 4)
  blades.forEach((blade, bladeIndex) => {
    blade.root.toArray(roots, bladeIndex * 3)
    blade.up.toArray(ups, bladeIndex * 3)
    randoms.set(blade.random, bladeIndex * 4)
  })
  geometry.setAttribute('instanceRoot', new InstancedBufferAttribute(roots, 3))
  geometry.setAttribute('instanceUp', new InstancedBufferAttribute(ups, 3))
  geometry.setAttribute('instanceRandom', new InstancedBufferAttribute(randoms, 4))
  geometry.instanceCount = blades.length
  return geometry
}

const vertexDeclarations = `
attribute vec3 instanceRoot;
attribute vec3 instanceUp;
attribute vec4 instanceRandom;
uniform float uTime;
uniform vec3 uCharacterPosition;
uniform float uPushRadius;
uniform float uPushStrength;
varying vec2 vBladeUv;
varying float vColorChoice;
`

const bladeVertexPosition = `
vec3 bladeUp = normalize(instanceUp);
vec3 helperAxis = abs(bladeUp.y) < 0.95 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
vec3 baseRight = normalize(cross(helperAxis, bladeUp));
vec3 baseForward = cross(bladeUp, baseRight);
float yaw = instanceRandom.y * 6.2832;
vec3 bladeRight = baseRight * cos(yaw) + baseForward * sin(yaw);
vec3 bladeForward = cross(bladeUp, bladeRight);
float bladeScale = mix(0.75, 1.35, instanceRandom.x);
float topWeight = uv.y * uv.y;

vec3 transformed = instanceRoot + (bladeRight * position.x + bladeUp * position.y + bladeForward * position.z) * bladeScale;

vec3 windDirection = normalize(vec3(0.8, 0.15, 0.6) - bladeUp * dot(vec3(0.8, 0.15, 0.6), bladeUp));
float gustWave = sin(dot(instanceRoot, windDirection) * 0.9 - uTime * 1.6) * 0.5 + 0.5;
float gust = gustWave * gustWave * mix(0.08, 0.2, instanceRandom.z);
float flutter = sin(uTime * 4.2 + instanceRandom.w * 6.2832 + dot(instanceRoot, vec3(2.1, 1.3, 1.7))) * 0.025;
transformed += (windDirection * (gust + 0.03) + bladeRight * flutter) * topWeight * bladeScale;

vec3 awayFromCharacter = instanceRoot - uCharacterPosition;
awayFromCharacter -= bladeUp * dot(awayFromCharacter, bladeUp);
float characterDistance = length(awayFromCharacter);
float pushAmount = (1.0 - smoothstep(0.0, uPushRadius, characterDistance)) * uPushStrength;
transformed += (awayFromCharacter / max(characterDistance, 0.001)) * pushAmount * topWeight;

vBladeUv = uv;
vColorChoice = instanceRandom.w;
`

const fragmentDeclarations = `
uniform vec3 uColorLight;
uniform vec3 uColorMid;
uniform vec3 uColorDeep;
varying vec2 vBladeUv;
varying float vColorChoice;
`

const bladeFragmentColor = `
vec3 tipColor = uColorMid;
if (vColorChoice < 0.33) tipColor = uColorDeep;
if (vColorChoice > 0.66) tipColor = uColorLight;
vec3 baseColor = uColorDeep * 0.82;
diffuseColor.rgb = mix(baseColor, tipColor * 1.08, smoothstep(0.0, 0.85, vBladeUv.y));
`

function grassMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uCharacterPosition: { value: new Vector3() },
    uPushRadius: { value: MINIMUM_PUSH_RADIUS },
    uPushStrength: { value: 0 },
    uColorLight: { value: new Color('#a6cf7c') },
    uColorMid: { value: new Color('#8fbe6f') },
    uColorDeep: { value: new Color('#76a95f') },
  }

  const material = toonMaterial({ variation: 'none' })
  material.side = DoubleSide
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms, seasonUniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${vertexDeclarations}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(instanceUp);')
      .replace('#include <begin_vertex>', bladeVertexPosition)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${fragmentDeclarations}\n${SEASON_DECLARATION}`)
      .replace('#include <color_fragment>', `${bladeFragmentColor}\n${GRASS_SEASON_FRAGMENT}`)
  }

  return { material, uniforms }
}

function createPatch(blades: GrassBlade[], quad: BufferGeometry, material: ReturnType<typeof toonMaterial>): GrassPatch {
  const geometry = patchGeometry(blades, quad)
  const boundingSphere = boundingSphereOf(blades)
  geometry.boundingSphere = boundingSphere

  const mesh = new Mesh(geometry, material)
  mesh.receiveShadow = true
  mesh.frustumCulled = true
  return { mesh, boundingSphere }
}

export function createGrass(options: { roots: GrassRoot[] }) {
  const random = createSeededRandom(GRASS_SEED)
  const blades = bladesFromRoots(options.roots, random)
  const { material, uniforms } = grassMaterial()
  const quad = taperedBladeGeometry()
  const patches = groupBladesIntoPatches(blades).map((patchBlades) => createPatch(patchBlades, quad, material))

  const object = new Group()
  object.name = 'grass'
  object.userData.excludeFromOutline = true
  for (const patch of patches) object.add(patch.mesh)

  function hideDistantPatches(characterPosition: Vector3) {
    for (const patch of patches) {
      const distance = patch.boundingSphere.center.distanceTo(characterPosition) - patch.boundingSphere.radius
      patch.mesh.visible = distance < VISIBLE_DISTANCE
    }
  }

  function update(frame: { elapsedSeconds: number; characterPosition: Vector3; characterSpeed: number }) {
    const speedRatio = MathUtils.clamp(frame.characterSpeed / SPRINT_SPEED, 0, 1)
    uniforms.uTime.value = frame.elapsedSeconds
    uniforms.uCharacterPosition.value.copy(frame.characterPosition)
    uniforms.uPushRadius.value = MathUtils.lerp(MINIMUM_PUSH_RADIUS, MAXIMUM_PUSH_RADIUS, speedRatio)
    uniforms.uPushStrength.value = MathUtils.lerp(0.1, MAXIMUM_PUSH_STRENGTH, speedRatio)
    hideDistantPatches(frame.characterPosition)
  }

  return { object, update, bladeCount: blades.length, patchCount: patches.length }
}
