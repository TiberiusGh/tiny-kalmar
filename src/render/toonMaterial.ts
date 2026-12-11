import { LAND_TOP_RADIUS } from '../kalmar/projection'
import { LAMP_LIGHT_COUNT, lampLightPositionsUniform } from './lampLights'
import { SEASON_DECLARATION, seasonUniforms, SNOW_ON_SURFACE } from './season'
import { addWaterSurface, WATER_VARIATION } from './waterSurface'
import { Color, DataTexture, MeshToonMaterial, NearestFilter, RedFormat, type ColorRepresentation, type Texture } from 'three'

export type SurfaceVariation = 'standard' | 'ground' | 'pocket' | 'gravel' | 'water' | 'none'

const PAVING_FADE_START_HEIGHT = 0.6
const PAVING_FADE_END_HEIGHT = 0.95

export function pavingHeightStrength(heightAboveGround: number) {
  const fade = Math.min(1, Math.max(0, (heightAboveGround - PAVING_FADE_START_HEIGHT) / (PAVING_FADE_END_HEIGHT - PAVING_FADE_START_HEIGHT)))
  return 1 - fade * fade * (3 - 2 * fade)
}

export const lampGlowUniform = { value: 0 }
export const cloudShadowUniforms = {
  cloudShadowTime: { value: 0 },
  cloudShadowStrength: { value: 1 },
}
const LAMP_GLASS_LINEAR = new Color('#ffe9a8')
const WINDOW_PANE_LINEAR = new Color('#34475c')

type SurfaceShader = Parameters<NonNullable<MeshToonMaterial['onBeforeCompile']>>[0]

let sharedGradientMap: DataTexture | null = null

function threeToneGradientMap() {
  if (sharedGradientMap) return sharedGradientMap
  sharedGradientMap = new DataTexture(new Uint8Array([150, 210, 255]), 3, 1, RedFormat)
  sharedGradientMap.minFilter = NearestFilter
  sharedGradientMap.magFilter = NearestFilter
  sharedGradientMap.needsUpdate = true
  return sharedGradientMap
}

const NOISE_FUNCTIONS = /* glsl */ `
varying vec3 vSurfaceWorldPosition;
varying float vSurfaceUpness;

float surfaceHash(vec3 cell) {
  return fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

float surfaceNoise(vec3 point) {
  vec3 cell = floor(point);
  vec3 blend = smoothstep(0.0, 1.0, fract(point));
  float bottomFront = mix(surfaceHash(cell), surfaceHash(cell + vec3(1.0, 0.0, 0.0)), blend.x);
  float bottomBack = mix(surfaceHash(cell + vec3(0.0, 0.0, 1.0)), surfaceHash(cell + vec3(1.0, 0.0, 1.0)), blend.x);
  float topFront = mix(surfaceHash(cell + vec3(0.0, 1.0, 0.0)), surfaceHash(cell + vec3(1.0, 1.0, 0.0)), blend.x);
  float topBack = mix(surfaceHash(cell + vec3(0.0, 1.0, 1.0)), surfaceHash(cell + vec3(1.0, 1.0, 1.0)), blend.x);
  return mix(mix(bottomFront, bottomBack, blend.z), mix(topFront, topBack, blend.z), blend.y);
}

vec2 cobbleCell(vec3 point) {
  vec3 baseCell = floor(point);
  float nearestDistance = 1000.0;
  float secondNearestDistance = 1000.0;
  float nearestRandom = 0.0;
  for (int offsetX = -1; offsetX <= 1; offsetX++) {
    for (int offsetY = -1; offsetY <= 1; offsetY++) {
      for (int offsetZ = -1; offsetZ <= 1; offsetZ++) {
        vec3 cell = baseCell + vec3(float(offsetX), float(offsetY), float(offsetZ));
        vec3 featureOffset = vec3(
          surfaceHash(cell + vec3(19.1, 7.7, 3.3)),
          surfaceHash(cell + vec3(5.5, 11.3, 23.9)),
          surfaceHash(cell + vec3(41.3, 13.1, 87.7))
        );
        float distanceToFeature = length(cell + featureOffset - point);
        if (distanceToFeature < nearestDistance) {
          secondNearestDistance = nearestDistance;
          nearestDistance = distanceToFeature;
          nearestRandom = surfaceHash(cell + vec3(91.7, 53.3, 17.9));
        } else if (distanceToFeature < secondNearestDistance) {
          secondNearestDistance = distanceToFeature;
        }
      }
    }
  }
  return vec2(secondNearestDistance - nearestDistance, nearestRandom);
}
`

const STANDARD_VARIATION = /* glsl */ `
float broadPatch = surfaceNoise(vSurfaceWorldPosition * 0.45) - 0.5;
float fineGrain = surfaceNoise(vSurfaceWorldPosition * 3.2) - 0.5;
float brushAcross = surfaceNoise(vec3(vSurfaceWorldPosition.x * 9.0, vSurfaceWorldPosition.y * 1.6, vSurfaceWorldPosition.z * 9.0)) - 0.5;
float brushAlong = surfaceNoise(vec3(vSurfaceWorldPosition.x * 1.6, vSurfaceWorldPosition.y * 9.0, vSurfaceWorldPosition.z * 1.6)) - 0.5;
diffuseColor.rgb *= 1.0 + broadPatch * 0.12 + fineGrain * 0.05 + (brushAcross + brushAlong) * 0.05;
`

const GROUND_VARIATION = /* glsl */ `
float broadPatch = surfaceNoise(vSurfaceWorldPosition * 0.35);
float fineGrain = surfaceNoise(vSurfaceWorldPosition * 2.6) - 0.5;
float greenness = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 6.0, 0.0, 1.0);
vec3 dryGrass = diffuseColor.rgb * vec3(1.12, 1.02, 0.78);
vec3 lushGrass = diffuseColor.rgb * vec3(0.86, 0.95, 0.86);
vec3 patched = mix(lushGrass, dryGrass, smoothstep(0.35, 0.75, broadPatch));
diffuseColor.rgb = mix(diffuseColor.rgb, patched, greenness);
diffuseColor.rgb *= 1.0 + fineGrain * 0.07;
`

const POCKET_VARIATION = `${STANDARD_VARIATION}
float heightAboveGround = length(vSurfaceWorldPosition) - ${LAND_TOP_RADIUS.toFixed(4)};
float groundLevelness = 1.0 - smoothstep(${PAVING_FADE_START_HEIGHT.toFixed(2)}, ${PAVING_FADE_END_HEIGHT.toFixed(2)}, heightAboveGround);
float saturationOfSurface = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b));
float lumaOfSurface = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
float isPaving = groundLevelness * step(0.92, vSurfaceUpness) * step(saturationOfSurface, 0.3) * step(0.35, lumaOfSurface) * step(lumaOfSurface, 0.82);
vec2 cobble = cobbleCell(vSurfaceWorldPosition * 2.6);
float mortar = 1.0 - smoothstep(0.03, 0.09, cobble.x);
vec3 paved = diffuseColor.rgb * (0.96 + cobble.y * 0.08) * (1.0 - mortar * 0.18);
diffuseColor.rgb = mix(diffuseColor.rgb, paved, isPaving);
`

const GRAVEL_VARIATION = `${STANDARD_VARIATION}
float speckle = surfaceNoise(vSurfaceWorldPosition * 14.0);
diffuseColor.rgb *= 0.95 + step(0.72, speckle) * 0.1 - step(speckle, 0.18) * 0.08;
`

const CLOUD_SHADOW = /* glsl */ `
uniform float cloudShadowTime;
uniform float cloudShadowStrength;
`

const CLOUD_SHADOW_DARKENING = /* glsl */ `
vec3 cloudShadowPoint = vSurfaceWorldPosition * 0.09 + vec3(cloudShadowTime * 0.05, cloudShadowTime * 0.02, cloudShadowTime * 0.035);
float cloudShadowCover = smoothstep(0.5, 0.56, surfaceNoise(cloudShadowPoint) * 0.7 + surfaceNoise(cloudShadowPoint * 2.1) * 0.3);
diffuseColor.rgb *= 1.0 - cloudShadowCover * 0.26 * cloudShadowStrength;
`

const LAMP_UNIFORM_DECLARATION = /* glsl */ `
uniform vec3 lampGlassColor;
uniform vec3 windowPaneColor;
const vec3 LIT_WINDOW_COLOR = vec3(1.0, 0.62, 0.26);
const float LIT_WINDOW_SHARE = 0.55;
const float WINDOW_ROOM_SIZE = 1.1;
`

const LAMP_POOL_REACH = 3.8

const LAMP_POOL_DECLARATION = /* glsl */ `
uniform float lampGlow;
uniform vec3 lampLightPositions[${LAMP_LIGHT_COUNT}];
const vec3 LAMP_POOL_COLOR = vec3(1.0, 0.72, 0.38);
`

const LAMP_POOL_LIGHT = /* glsl */ `
float lampPoolLight = 0.0;
for (int index = 0; index < ${LAMP_LIGHT_COUNT}; index++) {
  vec3 toLamp = lampLightPositions[index] - vSurfaceWorldPosition;
  float reach = max(0.0, 1.0 - dot(toLamp, toLamp) / ${(LAMP_POOL_REACH * LAMP_POOL_REACH).toFixed(2)});
  lampPoolLight += reach * reach;
}
totalEmissiveRadiance += diffuseColor.rgb * LAMP_POOL_COLOR * min(lampPoolLight, 1.4) * lampGlow * 1.7;
`

const LAMP_SURFACE_TEST = /* glsl */ `
#ifdef USE_COLOR
float isLampSurface = 1.0 - step(0.06, distance(vColor.rgb, lampGlassColor));
float isWindowPane = 1.0 - step(0.02, distance(vColor.rgb, windowPaneColor));
#else
float isLampSurface = 0.0;
float isWindowPane = 0.0;
#endif
float isLitRoom = step(surfaceHash(floor(vSurfaceWorldPosition / WINDOW_ROOM_SIZE)), LIT_WINDOW_SHARE);
`

const LAMP_EMISSION = /* glsl */ `
totalEmissiveRadiance += lampGlassColor * isLampSurface * lampGlow * 1.8;
totalEmissiveRadiance += LIT_WINDOW_COLOR * isWindowPane * isLitRoom * lampGlow * 1.1;
`

function variationShader(variation: SurfaceVariation) {
  if (variation === 'ground') return GROUND_VARIATION
  if (variation === 'pocket') return POCKET_VARIATION
  if (variation === 'gravel') return GRAVEL_VARIATION
  if (variation === 'water') return WATER_VARIATION
  return STANDARD_VARIATION
}

function seasonalCover(variation: SurfaceVariation) {
  if (variation === 'water') return ''
  return SNOW_ON_SURFACE
}

function addLampPools(shader: SurfaceShader) {
  shader.uniforms.lampGlow = lampGlowUniform
  shader.uniforms.lampLightPositions = lampLightPositionsUniform
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>${LAMP_POOL_DECLARATION}`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>${LAMP_POOL_LIGHT}`)
}

function addLampGlow(shader: SurfaceShader) {
  shader.uniforms.lampGlassColor = { value: LAMP_GLASS_LINEAR }
  shader.uniforms.windowPaneColor = { value: WINDOW_PANE_LINEAR }
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>${LAMP_UNIFORM_DECLARATION}`)
    .replace('#include <color_fragment>', `#include <color_fragment>${LAMP_SURFACE_TEST}`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>${LAMP_EMISSION}`)
}

function withSurfaceVariation(material: MeshToonMaterial, variation: SurfaceVariation) {
  if (variation === 'none') return material
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfaceWorldPosition;\nvarying float vSurfaceUpness;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvSurfaceWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvSurfaceUpness = dot(normalize(mat3(modelMatrix) * objectNormal), normalize((modelMatrix * vec4(transformed, 1.0)).xyz));',
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE_FUNCTIONS}`)
      .replace('#include <common>', `#include <common>\n${CLOUD_SHADOW}\n${SEASON_DECLARATION}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${variationShader(variation)}\n${CLOUD_SHADOW_DARKENING}\n${seasonalCover(variation)}`)
    Object.assign(shader.uniforms, cloudShadowUniforms, seasonUniforms)
    addLampPools(shader)
    if (variation === 'pocket') addLampGlow(shader)
    if (variation === 'water') addWaterSurface(shader)
  }
  material.customProgramCacheKey = () => `surface-variation-${variation}`
  return material
}

export function toonMaterial(options: { color?: ColorRepresentation; vertexColors?: boolean; map?: Texture; variation?: SurfaceVariation } = {}) {
  const material = new MeshToonMaterial({
    color: new Color(options.color ?? 0xffffff),
    vertexColors: options.vertexColors ?? false,
    map: options.map ?? null,
    gradientMap: threeToneGradientMap(),
  })
  return withSurfaceVariation(material, options.variation ?? 'standard')
}
