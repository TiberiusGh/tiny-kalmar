import { Color, type DirectionalLight, type Fog, type HemisphereLight } from 'three'
import { cloudShadowUniforms, lampGlowUniform } from './toonMaterial'
import { waterUniforms } from './waterSurface'
import type { SkyColors } from './sky'

export const DAY_CYCLE_SECONDS = 720
const CYCLE_START_OFFSET_SECONDS = 60
const DAYTIME_SUN_INTENSITY = 2.4
const NIGHT_SUN_INTENSITY = 0.8

export interface DayLighting {
  sunColor: Color
  sunIntensity: number
  sunElevation: number
  hemisphereSky: Color
  hemisphereGround: Color
  hemisphereIntensity: number
  horizon: Color
  zenith: Color
  cloudLight: Color
  cloudShade: Color
  fog: Color
  lampGlow: number
}

interface DayKeyframe {
  fraction: number
  lighting: DayLighting
}

interface KeyframeSpan {
  start: DayKeyframe
  end: DayKeyframe
  endFraction: number
}

interface TimeOfDayScene {
  sun: DirectionalLight
  hemisphere: HemisphereLight
  fog: Fog
  sky: { setColors(colors: SkyColors): void }
}

const DAY_KEYFRAMES: DayKeyframe[] = [
  {
    fraction: 0,
    lighting: {
      sunColor: new Color('#fff4e0'),
      sunIntensity: 2.4,
      sunElevation: 1,
      hemisphereSky: new Color('#dff6ff'),
      hemisphereGround: new Color('#a89f80'),
      hemisphereIntensity: 1.3,
      horizon: new Color('#cdeee6'),
      zenith: new Color('#6cc4c2'),
      cloudLight: new Color('#fbfdf8'),
      cloudShade: new Color('#c9e3e6'),
      fog: new Color('#cdeee6'),
      lampGlow: 0,
    },
  },
  {
    fraction: 0.55,
    lighting: {
      sunColor: new Color('#fff4e0'),
      sunIntensity: 2.4,
      sunElevation: 1,
      hemisphereSky: new Color('#dff6ff'),
      hemisphereGround: new Color('#a89f80'),
      hemisphereIntensity: 1.3,
      horizon: new Color('#cdeee6'),
      zenith: new Color('#6cc4c2'),
      cloudLight: new Color('#fbfdf8'),
      cloudShade: new Color('#c9e3e6'),
      fog: new Color('#cdeee6'),
      lampGlow: 0,
    },
  },
  {
    fraction: 0.7,
    lighting: {
      sunColor: new Color('#ffc27a'),
      sunIntensity: 2.1,
      sunElevation: 0.38,
      hemisphereSky: new Color('#ffe2c4'),
      hemisphereGround: new Color('#a08a6a'),
      hemisphereIntensity: 1.15,
      horizon: new Color('#ffd9a8'),
      zenith: new Color('#7fb7c9'),
      cloudLight: new Color('#ffe6c7'),
      cloudShade: new Color('#e3b8a6'),
      fog: new Color('#f5d9b5'),
      lampGlow: 0.2,
    },
  },
  {
    fraction: 0.8,
    lighting: {
      sunColor: new Color('#c88aa8'),
      sunIntensity: 1.1,
      sunElevation: 0.18,
      hemisphereSky: new Color('#a9a6d6'),
      hemisphereGround: new Color('#5a5868'),
      hemisphereIntensity: 1.25,
      horizon: new Color('#e8a98f'),
      zenith: new Color('#3f5f8f'),
      cloudLight: new Color('#f2b8a6'),
      cloudShade: new Color('#8a7ea8'),
      fog: new Color('#b49cb4'),
      lampGlow: 1,
    },
  },
  {
    fraction: 0.88,
    lighting: {
      sunColor: new Color('#9fb3e6'),
      sunIntensity: 0.8,
      sunElevation: 0.25,
      hemisphereSky: new Color('#8fa6d9'),
      hemisphereGround: new Color('#47506a'),
      hemisphereIntensity: 1.3,
      horizon: new Color('#9bb4d6'),
      zenith: new Color('#2f4f7f'),
      cloudLight: new Color('#c9d3ee'),
      cloudShade: new Color('#7f8db3'),
      fog: new Color('#93a6c6'),
      lampGlow: 1,
    },
  },
  {
    fraction: 0.96,
    lighting: {
      sunColor: new Color('#ffd2b0'),
      sunIntensity: 1.8,
      sunElevation: 0.5,
      hemisphereSky: new Color('#ffe6d6'),
      hemisphereGround: new Color('#97907a'),
      hemisphereIntensity: 1.15,
      horizon: new Color('#f7d8c9'),
      zenith: new Color('#79bcc6'),
      cloudLight: new Color('#fff1e6'),
      cloudShade: new Color('#d9c2c6'),
      fog: new Color('#f1dccf'),
      lampGlow: 0.3,
    },
  },
]

function blendNumber(start: number, end: number, blend: number) {
  return start + (end - start) * blend
}

function blendLighting(start: DayLighting, end: DayLighting, blend: number): DayLighting {
  return {
    sunColor: new Color().lerpColors(start.sunColor, end.sunColor, blend),
    sunIntensity: blendNumber(start.sunIntensity, end.sunIntensity, blend),
    sunElevation: blendNumber(start.sunElevation, end.sunElevation, blend),
    hemisphereSky: new Color().lerpColors(start.hemisphereSky, end.hemisphereSky, blend),
    hemisphereGround: new Color().lerpColors(start.hemisphereGround, end.hemisphereGround, blend),
    hemisphereIntensity: blendNumber(start.hemisphereIntensity, end.hemisphereIntensity, blend),
    horizon: new Color().lerpColors(start.horizon, end.horizon, blend),
    zenith: new Color().lerpColors(start.zenith, end.zenith, blend),
    cloudLight: new Color().lerpColors(start.cloudLight, end.cloudLight, blend),
    cloudShade: new Color().lerpColors(start.cloudShade, end.cloudShade, blend),
    fog: new Color().lerpColors(start.fog, end.fog, blend),
    lampGlow: blendNumber(start.lampGlow, end.lampGlow, blend),
  }
}

function keyframeSpan(index: number): KeyframeSpan {
  const start = DAY_KEYFRAMES[index]
  const isLast = index === DAY_KEYFRAMES.length - 1
  const end = isLast ? DAY_KEYFRAMES[0] : DAY_KEYFRAMES[index + 1]
  return { start, end, endFraction: isLast ? end.fraction + 1 : end.fraction }
}

function normalisedFraction(cycleFraction: number) {
  return cycleFraction - Math.floor(cycleFraction)
}

export function dayLightingAt(cycleFraction: number): DayLighting {
  const fraction = normalisedFraction(cycleFraction)
  for (let index = 0; index < DAY_KEYFRAMES.length; index += 1) {
    const span = keyframeSpan(index)
    if (fraction < span.start.fraction || fraction > span.endFraction) continue
    const blend = (fraction - span.start.fraction) / (span.endFraction - span.start.fraction)
    return blendLighting(span.start.lighting, span.end.lighting, blend)
  }
  return blendLighting(DAY_KEYFRAMES[0].lighting, DAY_KEYFRAMES[0].lighting, 0)
}

function applyLighting(scene: TimeOfDayScene, lighting: DayLighting) {
  scene.sun.color.copy(lighting.sunColor)
  scene.sun.intensity = lighting.sunIntensity
  scene.hemisphere.color.copy(lighting.hemisphereSky)
  scene.hemisphere.groundColor.copy(lighting.hemisphereGround)
  scene.hemisphere.intensity = lighting.hemisphereIntensity
  scene.fog.color.copy(lighting.fog)
  scene.sky.setColors({
    horizon: lighting.horizon,
    zenith: lighting.zenith,
    cloudLight: lighting.cloudLight,
    cloudShade: lighting.cloudShade,
  })
  lampGlowUniform.value = lighting.lampGlow
  waterUniforms.waterSkyColor.value.copy(lighting.horizon)
  waterUniforms.sunGlint.value = lighting.sunIntensity / DAYTIME_SUN_INTENSITY
  cloudShadowUniforms.cloudShadowStrength.value = Math.max(0, (lighting.sunIntensity - NIGHT_SUN_INTENSITY) / (DAYTIME_SUN_INTENSITY - NIGHT_SUN_INTENSITY))
}

export function cycleFractionFromUrl(): number | null {
  const value = new URLSearchParams(location.search).get('time')
  if (!value) return null
  const fraction = Number(value)
  if (Number.isNaN(fraction)) return null
  return fraction
}

export function createTimeOfDay(scene: TimeOfDayScene) {
  const fixedFraction = cycleFractionFromUrl()

  function update(elapsedSeconds: number): DayLighting {
    const fraction = fixedFraction ?? normalisedFraction((elapsedSeconds + CYCLE_START_OFFSET_SECONDS) / DAY_CYCLE_SECONDS)
    const lighting = dayLightingAt(fraction)
    applyLighting(scene, lighting)
    cloudShadowUniforms.cloudShadowTime.value = elapsedSeconds
    return lighting
  }

  return { update }
}
