import {
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  MathUtils,
  Mesh,
  PlaneGeometry,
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
const BLADE_WIDTH = 0.1
const BLADE_HEIGHT = 0.26
const VISIBLE_DISTANCE = 22
const SPRINT_SPEED = 4.5
const MINIMUM_PUSH_RADIUS = 0.5
const MAXIMUM_PUSH_RADIUS = 1.2
const MAXIMUM_PUSH_STRENGTH = 0.3

function bladesFromRoots(roots: GrassRoot[], random: SeededRandom): GrassBlade[] {
  return roots.map((grassRoot) => ({
    root: grassRoot.position,
    up: grassRoot.up,
    random: [random.next(), random.next(), random.next(), random.next()],
  }))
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

function bladeQuadGeometry() {
  return new PlaneGeometry(BLADE_WIDTH, BLADE_HEIGHT, 1, 3).translate(0, BLADE_HEIGHT / 2, 0)
}

function patchGeometry(blades: GrassBlade[], quad: PlaneGeometry) {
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
vec3 directionFromCamera = normalize(instanceRoot - cameraPosition);
vec3 bladeRight = normalize(cross(directionFromCamera, bladeUp));
float bladeScale = mix(0.8, 1.3, instanceRandom.x);
float topWeight = uv.y * uv.y;

vec3 transformed = instanceRoot + bladeRight * position.x * bladeScale + bladeUp * position.y * bladeScale;

float windPhase = dot(instanceRoot, vec3(0.9, 0.6, 0.8));
float windSway = sin(uTime * 1.1 + windPhase * 1.7) * 0.65 + sin(uTime * 2.3 + windPhase * 3.1 + instanceRandom.y * 6.2832) * 0.35;
float windAmplitude = mix(0.05, 0.15, instanceRandom.z);
transformed += bladeRight * windSway * windAmplitude * topWeight;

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
float bladeHalfWidth = 0.5 * pow(1.0 - vBladeUv.y, 0.7);
if (abs(vBladeUv.x - 0.5) > bladeHalfWidth) discard;

vec3 tipColor = uColorMid;
if (vColorChoice < 0.33) tipColor = uColorDeep;
if (vColorChoice > 0.66) tipColor = uColorLight;
diffuseColor.rgb = mix(tipColor * 0.75, tipColor, smoothstep(0.0, 0.7, vBladeUv.y));
`

function grassMaterial() {
  const uniforms = {
    uTime: { value: 0 },
    uCharacterPosition: { value: new Vector3() },
    uPushRadius: { value: MINIMUM_PUSH_RADIUS },
    uPushStrength: { value: 0 },
    uColorLight: { value: new Color('#93bf70') },
    uColorMid: { value: new Color('#7fb069') },
    uColorDeep: { value: new Color('#6a9a5a') },
  }

  const material = toonMaterial({ variation: 'none' })
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${vertexDeclarations}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(instanceUp);')
      .replace('#include <begin_vertex>', bladeVertexPosition)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${fragmentDeclarations}`)
      .replace('#include <color_fragment>', bladeFragmentColor)
  }

  return { material, uniforms }
}

function createPatch(blades: GrassBlade[], quad: PlaneGeometry, material: ReturnType<typeof toonMaterial>): GrassPatch {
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
  const quad = bladeQuadGeometry()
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
