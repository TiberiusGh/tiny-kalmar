import { Color, Vector3, type MeshToonMaterial } from 'three'

type SurfaceShader = Parameters<NonNullable<MeshToonMaterial['onBeforeCompile']>>[0]

export const waterUniforms = {
  waterTime: { value: 0 },
  waterSkyColor: { value: new Color('#cdeee6') },
  sunDirection: { value: new Vector3(0, 1, 0) },
  sunGlint: { value: 1 },
}

const WATER_DECLARATION = /* glsl */ `
uniform float waterTime;
uniform vec3 waterSkyColor;
uniform vec3 sunDirection;
uniform float sunGlint;
`

export const WATER_VARIATION = /* glsl */ `
vec3 waterUp = normalize(vSurfaceWorldPosition);
float rippleLarge = surfaceNoise(vSurfaceWorldPosition * 1.1 + vec3(waterTime * 0.22, 0.0, waterTime * 0.16));
float rippleSmall = surfaceNoise(vSurfaceWorldPosition * 2.6 - vec3(waterTime * 0.18, waterTime * 0.12, 0.0));
float ripple = rippleLarge * 0.6 + rippleSmall * 0.4;
float rippleStreak = smoothstep(0.6, 0.63, ripple) * (1.0 - smoothstep(0.67, 0.7, ripple));
float rippleTrough = 1.0 - smoothstep(0.26, 0.36, ripple);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + 0.03, rippleStreak * 0.7);
diffuseColor.rgb *= 1.0 - rippleTrough * 0.1;
vec3 waterViewDirection = normalize(cameraPosition - vSurfaceWorldPosition);
float waterFresnel = pow(1.0 - clamp(dot(waterViewDirection, waterUp), 0.0, 1.0), 3.0);
diffuseColor.rgb *= 1.0 - waterFresnel * 0.3;
vec3 rippledNormal = normalize(waterUp + (vec3(rippleLarge, rippleSmall, rippleLarge * rippleSmall) - 0.5) * 0.4);
float glintAlignment = dot(rippledNormal, normalize(sunDirection + waterViewDirection));
`

const WATER_EMISSION = /* glsl */ `
totalEmissiveRadiance += waterSkyColor * waterFresnel * 0.5;
totalEmissiveRadiance += vec3(1.0, 0.96, 0.86) * step(0.992, glintAlignment) * sunGlint;
`

export function addWaterSurface(shader: SurfaceShader) {
  Object.assign(shader.uniforms, waterUniforms)
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>${WATER_DECLARATION}`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>${WATER_EMISSION}`)
}
