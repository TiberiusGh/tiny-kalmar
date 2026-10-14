import type { WebGLProgramParametersWithUniforms } from 'three'
import { LAND_TOP_RADIUS } from '../kalmar/projection'
import { toonMaterial } from './toonMaterial'

const foliageTime = { value: 0 }

const SWAY_DECLARATIONS = `
uniform float uFoliageTime;
uniform float uFoliageGroundRadius;
`

const SWAY_DISPLACEMENT = `
#include <begin_vertex>
vec3 swayUp = normalize(transformed);
float swayHeight = max(length(transformed) - uFoliageGroundRadius, 0.0);
vec3 swaySide = normalize(cross(vec3(0.0, 1.0, 0.0), swayUp) + vec3(0.0001, 0.0, 0.0));
float swayPhase = dot(transformed, vec3(0.31, 0.23, 0.27));
float swayAmount = sin(uFoliageTime * 1.3 + swayPhase) * 0.65 + sin(uFoliageTime * 2.9 + swayPhase * 1.9) * 0.2;
transformed += swaySide * swayAmount * 0.011 * swayHeight * swayHeight;
`

export function swayingFoliageMaterial() {
  const material = toonMaterial({ vertexColors: true, variation: 'none' })
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uFoliageTime = foliageTime
    shader.uniforms.uFoliageGroundRadius = { value: LAND_TOP_RADIUS }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${SWAY_DECLARATIONS}`)
      .replace('#include <begin_vertex>', SWAY_DISPLACEMENT)
  }
  material.customProgramCacheKey = () => 'swaying-foliage'
  return material
}

export function setFoliageTime(elapsedSeconds: number) {
  foliageTime.value = elapsedSeconds
}
