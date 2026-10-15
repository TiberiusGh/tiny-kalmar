import { FOLIAGE_SWAY_DECLARATIONS, FOLIAGE_SWAY_OFFSET } from './foliageSway'

export const normalIdVertexShader = /* glsl */ `
#include <common>
${FOLIAGE_SWAY_DECLARATIONS}
uniform float swayWeight;
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>

varying vec3 vViewNormal;
varying vec3 vSurfaceColor;
varying float vUpness;

void main() {
  #ifdef USE_COLOR
    vSurfaceColor = color.rgb;
  #else
    vSurfaceColor = vec3(1.0);
  #endif
  #include <beginnormal_vertex>
  #include <morphinstance_vertex>
  #include <morphnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  if (swayWeight > 0.5) {
    ${FOLIAGE_SWAY_OFFSET}
    transformed += foliageSwayOffset;
  }
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  #include <project_vertex>

  vViewNormal = normalize(transformedNormal);
  vec3 worldNormal = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz);
  vec3 worldUp = normalize((modelMatrix * vec4(transformed, 1.0)).xyz);
  vUpness = dot(worldNormal, worldUp);
}
`

export const normalIdFragmentShader = /* glsl */ `
uniform float objectId;

varying vec3 vViewNormal;
varying vec3 vSurfaceColor;
varying float vUpness;

const float COLOR_LEVELS = 12.0;
const float GROUND_FACING = 0.85;

float surfaceColorId(vec3 color) {
  vec3 quantized = floor(color * COLOR_LEVELS + 0.5);
  return fract(dot(quantized, vec3(0.1371, 0.2713, 0.5317)));
}

void main() {
  vec3 viewNormal = normalize(vViewNormal);
  if (!gl_FrontFacing) viewNormal = -viewNormal;
  float colorId = vUpness > GROUND_FACING ? 0.0 : surfaceColorId(vSurfaceColor);
  gl_FragColor = vec4(viewNormal * 0.5 + 0.5, fract(objectId + colorId));
}
`

export const compositeVertexShader = /* glsl */ `
varying vec2 vUv;

void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

export const compositeFragmentShader = /* glsl */ `
uniform sampler2D colorTexture;
uniform sampler2D normalIdTexture;
uniform sampler2D depthTexture;
uniform vec2 resolution;
uniform float cameraNear;
uniform float cameraFar;
uniform float lineWidth;
uniform vec3 outlineColor;

varying vec2 vUv;

const float FADE_START_DISTANCE = 12.0;
const float FADE_END_DISTANCE = 36.0;

float hash(vec2 cell) {
  return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
}

float valueNoise(vec2 point) {
  vec2 cell = floor(point);
  vec2 blend = smoothstep(0.0, 1.0, fract(point));
  float bottom = mix(hash(cell), hash(cell + vec2(1.0, 0.0)), blend.x);
  float top = mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), blend.x);
  return mix(bottom, top, blend.y);
}

float linearDistance(float depth) {
  float ndc = depth * 2.0 - 1.0;
  return 2.0 * cameraNear * cameraFar / (cameraFar + cameraNear - ndc * (cameraFar - cameraNear));
}

vec3 decodeNormal(vec4 normalId) {
  return normalize(normalId.rgb * 2.0 - 1.0);
}

float depthEdge(float center, float left, float right, float up, float down) {
  float curvature = abs(left + right - 2.0 * center) + abs(up + down - 2.0 * center);
  return smoothstep(0.01, 0.04, curvature / center);
}

float normalEdge(vec3 center, vec3 left, vec3 right, vec3 up, vec3 down) {
  float difference = (1.0 - dot(center, left)) + (1.0 - dot(center, right)) + (1.0 - dot(center, up)) + (1.0 - dot(center, down));
  return smoothstep(0.5, 1.2, difference);
}

float idEdge(float center, float left, float right, float up, float down) {
  float difference = abs(center - left) + abs(center - right) + abs(center - up) + abs(center - down);
  return smoothstep(0.02, 0.06, difference);
}

float outlineStrength(vec2 uv) {
  float centerDepth = texture2D(depthTexture, uv).r;
  if (centerDepth >= 1.0) return 0.0;

  vec2 pixel = uv * resolution;
  float breakup = valueNoise(pixel / 5.0);
  vec2 offset = vec2(lineWidth * (0.8 + 0.5 * breakup)) / resolution;
  vec2 leftUv = uv - vec2(offset.x, 0.0);
  vec2 rightUv = uv + vec2(offset.x, 0.0);
  vec2 upUv = uv + vec2(0.0, offset.y);
  vec2 downUv = uv - vec2(0.0, offset.y);

  float centerDistance = linearDistance(centerDepth);
  float depthSum = depthEdge(
    centerDistance,
    linearDistance(texture2D(depthTexture, leftUv).r),
    linearDistance(texture2D(depthTexture, rightUv).r),
    linearDistance(texture2D(depthTexture, upUv).r),
    linearDistance(texture2D(depthTexture, downUv).r)
  );

  vec4 center = texture2D(normalIdTexture, uv);
  vec4 left = texture2D(normalIdTexture, leftUv);
  vec4 right = texture2D(normalIdTexture, rightUv);
  vec4 up = texture2D(normalIdTexture, upUv);
  vec4 down = texture2D(normalIdTexture, downUv);

  float normalSum = normalEdge(decodeNormal(center), decodeNormal(left), decodeNormal(right), decodeNormal(up), decodeNormal(down));
  float idSum = idEdge(center.a, left.a, right.a, up.a, down.a);

  float combined = clamp(depthSum + normalSum + idSum, 0.0, 1.0);
  float inked = smoothstep(0.25, 0.75, combined * (0.7 + 0.6 * breakup));
  float distanceFade = 1.0 - smoothstep(FADE_START_DISTANCE, FADE_END_DISTANCE, centerDistance);
  return inked * distanceFade;
}

vec3 colorGrade(vec3 color) {
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(vec3(luma), color, 0.87);

  float shadowAmount = 1.0 - smoothstep(0.0, 0.55, luma);
  float highlightAmount = smoothstep(0.55, 1.0, luma);
  color += vec3(-0.035, 0.015, 0.04) * shadowAmount;
  color += vec3(0.03, 0.015, -0.02) * highlightAmount;

  color = (color - 0.5) * 0.94 + 0.5;
  color = color * 0.93 + 0.07;
  return clamp(color, 0.0, 1.0);
}

const float INK_SURFACE_DARKENING = 0.38;

vec3 inkFor(vec3 gradedSurface) {
  return min(outlineColor, gradedSurface * INK_SURFACE_DARKENING);
}

void main() {
  vec4 sceneColor = linearToOutputTexel(texture2D(colorTexture, vUv));
  vec3 gradedColor = colorGrade(sceneColor.rgb);
  gl_FragColor = vec4(mix(gradedColor, inkFor(gradedColor), outlineStrength(vUv)), 1.0);
}
`
