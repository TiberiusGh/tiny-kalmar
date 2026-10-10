import { Color, DataTexture, MeshToonMaterial, NearestFilter, RedFormat, type ColorRepresentation } from 'three'

export type SurfaceVariation = 'standard' | 'ground' | 'none'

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

function variationShader(variation: SurfaceVariation) {
  if (variation === 'ground') return GROUND_VARIATION
  return STANDARD_VARIATION
}

function withSurfaceVariation(material: MeshToonMaterial, variation: SurfaceVariation) {
  if (variation === 'none') return material
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSurfaceWorldPosition;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSurfaceWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE_FUNCTIONS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${variationShader(variation)}`)
  }
  material.customProgramCacheKey = () => `surface-variation-${variation}`
  return material
}

export function toonMaterial(options: { color?: ColorRepresentation; vertexColors?: boolean; variation?: SurfaceVariation } = {}) {
  const material = new MeshToonMaterial({
    color: new Color(options.color ?? 0xffffff),
    vertexColors: options.vertexColors ?? false,
    gradientMap: threeToneGradientMap(),
  })
  return withSurfaceVariation(material, options.variation ?? 'standard')
}
