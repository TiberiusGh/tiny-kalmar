import { DoubleSide, type WebGLProgramParametersWithUniforms } from 'three'
import { FOLIAGE_SWAY_DECLARATIONS, FOLIAGE_SWAY_UNIFORMS } from './foliageSway'
import { toonMaterial } from './toonMaterial'

export const FLAG_WAVE_DECLARATIONS = `
attribute float flagWindWeight;
`

export const FLAG_WAVE_OFFSET = `
float flagPhase = flagWindWeight * 7.0 - uFoliageTime * 3.4;
float flagAmount = sin(flagPhase) * 0.05 + sin(flagPhase * 2.1 + 1.3) * 0.02;
vec3 flagWaveOffset = objectNormal * flagAmount * flagWindWeight;
`

const WAVE_DISPLACEMENT = `
#include <begin_vertex>
${FLAG_WAVE_OFFSET}
transformed += flagWaveOffset;
`

export function wavingFlagMaterial() {
  const material = toonMaterial({ vertexColors: true, variation: 'none' })
  material.side = DoubleSide
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, FOLIAGE_SWAY_UNIFORMS)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${FOLIAGE_SWAY_DECLARATIONS}\n${FLAG_WAVE_DECLARATIONS}`)
      .replace('#include <begin_vertex>', WAVE_DISPLACEMENT)
  }
  material.customProgramCacheKey = () => 'waving-flag'
  return material
}
