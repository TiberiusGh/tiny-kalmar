import { DoubleSide, Vector3, type Texture, type WebGLProgramParametersWithUniforms } from 'three'
import { LAND_TOP_RADIUS } from '../kalmar/projection'
import { FOLIAGE_SEASON_FRAGMENT, FOLIAGE_SEASON_VERTEX, SEASON_DECLARATION, seasonUniforms } from './season'
import { toonMaterial } from './toonMaterial'

const foliageTime = { value: 0 }
const playerFocus = { value: new Vector3() }
const LEAF_ALPHA_CUTOFF = 0.5
const PLAYER_FOCUS_HEIGHT = 0.7
const SIGHT_CLEAR_RADIUS = 0.35
const SIGHT_FADE_RADIUS = 0.9

export const FOLIAGE_SWAY_UNIFORMS = { uFoliageTime: foliageTime, uFoliageGroundRadius: { value: LAND_TOP_RADIUS } }

export const FOLIAGE_SWAY_DECLARATIONS = `
uniform float uFoliageTime;
uniform float uFoliageGroundRadius;
`

export const FOLIAGE_SWAY_OFFSET = `
vec3 swayUp = normalize(transformed);
float swayHeight = max(length(transformed) - uFoliageGroundRadius, 0.0);
vec3 swaySide = normalize(cross(vec3(0.0, 1.0, 0.0), swayUp) + vec3(0.0001, 0.0, 0.0));
float swayPhase = dot(transformed, vec3(0.31, 0.23, 0.27));
float swayAmount = sin(uFoliageTime * 1.3 + swayPhase) * 0.65 + sin(uFoliageTime * 2.9 + swayPhase * 1.9) * 0.2;
vec3 foliageSwayOffset = swaySide * swayAmount * 0.011 * swayHeight * swayHeight;
`

const SWAY_DISPLACEMENT = `
#include <begin_vertex>
${FOLIAGE_SWAY_OFFSET}
transformed += foliageSwayOffset;
${FOLIAGE_SEASON_VERTEX}
`

export const PLAYER_SIGHT_UNIFORMS = { uFoliagePlayerFocus: playerFocus }

export const PLAYER_SIGHT_DECLARATIONS = `
uniform vec3 uFoliagePlayerFocus;

bool hidesPlayerFromCamera(vec3 worldPosition) {
  vec3 sightLine = uFoliagePlayerFocus - cameraPosition;
  float alongSight = clamp(dot(worldPosition - cameraPosition, sightLine) / max(dot(sightLine, sightLine), 0.0001), 0.0, 1.0);
  float distanceFromSight = distance(worldPosition, cameraPosition + sightLine * alongSight);
  float visibility = smoothstep(${SIGHT_CLEAR_RADIUS.toFixed(2)}, ${SIGHT_FADE_RADIUS.toFixed(2)}, distanceFromSight);
  float ditherThreshold = fract(dot(floor(gl_FragCoord.xy), vec2(0.5, 0.25))) + 0.125;
  return visibility < ditherThreshold;
}
`

const KEEP_PLAYER_IN_SIGHT = `
#include <clipping_planes_fragment>
if (hidesPlayerFromCamera(vFoliageWorldPosition)) discard;
`

const FOLIAGE_SEASON_VARYINGS = `
varying vec3 vFoliageWorldPosition;
varying float vFoliageUpness;
`

export function swayingFoliageMaterial(leafTexture: Texture | null = null) {
  const material = toonMaterial({ map: leafTexture ?? undefined, vertexColors: true, variation: 'none' })
  if (leafTexture) {
    material.alphaTest = LEAF_ALPHA_CUTOFF
    material.side = DoubleSide
  }
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, FOLIAGE_SWAY_UNIFORMS, seasonUniforms, PLAYER_SIGHT_UNIFORMS)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${FOLIAGE_SWAY_DECLARATIONS}\n${FOLIAGE_SEASON_VARYINGS}`)
      .replace('#include <begin_vertex>', SWAY_DISPLACEMENT)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${SEASON_DECLARATION}\n${FOLIAGE_SEASON_VARYINGS}\n${PLAYER_SIGHT_DECLARATIONS}`)
      .replace('#include <clipping_planes_fragment>', KEEP_PLAYER_IN_SIGHT)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FOLIAGE_SEASON_FRAGMENT}`)
  }
  material.customProgramCacheKey = () => 'swaying-foliage'
  return material
}

export function setFoliageTime(elapsedSeconds: number) {
  foliageTime.value = elapsedSeconds
}

export function keepPlayerInSight(characterPosition: Vector3) {
  const up = characterPosition.clone().normalize()
  playerFocus.value.copy(characterPosition).addScaledVector(up, PLAYER_FOCUS_HEIGHT)
}
