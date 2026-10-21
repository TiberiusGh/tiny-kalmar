import { LAND_TOP_RADIUS } from '../kalmar/projection'

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']
const SEASON_BY_MONTH: Season[] = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter']

export const seasonUniforms = {
  snowCover: { value: 0 },
  autumnTint: { value: 0 },
}

export const SEASON_DECLARATION = /* glsl */ `
uniform float snowCover;
uniform float autumnTint;
const vec3 SNOW_COLOR = vec3(0.77, 0.81, 0.89);
`

export const SNOW_ON_SURFACE = /* glsl */ `
float snowDrift = surfaceNoise(vSurfaceWorldPosition * 1.7) - 0.5;
float snowSettled = smoothstep(0.5, 0.72, vSurfaceUpness + snowDrift * 0.35);
float snowPatchiness = 0.72 + 0.28 * smoothstep(-0.2, 0.15, surfaceNoise(vSurfaceWorldPosition * 0.6) - 0.5);
diffuseColor.rgb = mix(diffuseColor.rgb, SNOW_COLOR * (0.94 + snowDrift * 0.12), snowSettled * snowPatchiness * snowCover);
`

export const FOLIAGE_SEASON_VERTEX = /* glsl */ `
vFoliageWorldPosition = transformed;
vFoliageUpness = dot(normalize(objectNormal), normalize(transformed));
`

export const FOLIAGE_SEASON_FRAGMENT = /* glsl */ `
float foliageTreeHash = fract(sin(dot(floor(vFoliageWorldPosition / 1.4), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
float foliageGreenness = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 5.0, 0.0, 1.0);
float foliageLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
vec3 autumnLeaves = mix(vec3(0.82, 0.38, 0.12), vec3(0.95, 0.68, 0.18), foliageTreeHash) * (0.55 + foliageLuma);
float isBroadleaf = smoothstep(0.1, 0.16, foliageLuma);
float turnsInAutumn = step(0.3, foliageTreeHash) * foliageGreenness * isBroadleaf;
diffuseColor.rgb = mix(diffuseColor.rgb, autumnLeaves, turnsInAutumn * autumnTint);
float snowOnCrown = smoothstep(0.05, 0.45, vFoliageUpness);
float foliageHeight = length(vFoliageWorldPosition) - ${LAND_TOP_RADIUS.toFixed(4)};
float buriedInSnow = 1.0 - smoothstep(0.12, 0.3, foliageHeight);
diffuseColor.rgb = mix(diffuseColor.rgb, SNOW_COLOR, max(snowOnCrown, buriedInSnow) * snowCover);
`

export const GRASS_SEASON_FRAGMENT = /* glsl */ `
diffuseColor.rgb = mix(diffuseColor.rgb, SNOW_COLOR * 0.92, snowCover * 0.8);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.18, 0.98, 0.7), autumnTint * 0.6);
`

export function seasonOfMonth(monthIndex: number): Season {
  return SEASON_BY_MONTH[monthIndex]
}

function isSeason(value: string | null): value is Season {
  return SEASONS.includes(value as Season)
}

export function currentSeason(): Season {
  const requested = new URLSearchParams(location.search).get('season')
  if (isSeason(requested)) return requested
  return seasonOfMonth(new Date().getMonth())
}

export function applySeason(season: Season) {
  seasonUniforms.snowCover.value = season === 'winter' ? 1 : 0
  seasonUniforms.autumnTint.value = season === 'autumn' ? 1 : 0
}
