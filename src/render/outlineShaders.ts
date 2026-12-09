import { FLAG_WAVE_DECLARATIONS, FLAG_WAVE_OFFSET } from './flagWave'
import { FOLIAGE_SWAY_DECLARATIONS, FOLIAGE_SWAY_OFFSET, PLAYER_SIGHT_DECLARATIONS } from './foliageSway'

export const normalIdVertexShader = /* glsl */ `
#include <common>
${FOLIAGE_SWAY_DECLARATIONS}
uniform float swayWeight;
${FLAG_WAVE_DECLARATIONS}
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>

varying vec3 vViewNormal;
varying vec3 vSurfaceColor;
varying float vUpness;
varying vec3 vWorldPosition;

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
  ${FLAG_WAVE_OFFSET}
  transformed += flagWaveOffset;
  #include <morphtarget_vertex>
  #include <skinning_vertex>
  #include <project_vertex>

  vViewNormal = normalize(transformedNormal);
  vec3 worldNormal = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz);
  vWorldPosition = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vUpness = dot(worldNormal, normalize(vWorldPosition));
}
`

export const normalIdFragmentShader = /* glsl */ `
uniform float objectId;
uniform float swayWeight;
${PLAYER_SIGHT_DECLARATIONS}

varying vec3 vViewNormal;
varying vec3 vSurfaceColor;
varying float vUpness;
varying vec3 vWorldPosition;

const float COLOR_LEVELS = 12.0;
const float GROUND_FACING = 0.85;

float surfaceColorId(vec3 color) {
  vec3 quantized = floor(color * COLOR_LEVELS + 0.5);
  return fract(dot(quantized, vec3(0.1371, 0.2713, 0.5317)));
}

void main() {
  if (swayWeight > 0.5 && hidesPlayerFromCamera(vWorldPosition)) discard;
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
uniform mat4 cameraProjection;
uniform mat4 cameraProjectionInverse;
uniform float tiltShift;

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

const int OCCLUSION_SAMPLES = 12;
const float OCCLUSION_RADIUS = 1.1;
const float OCCLUSION_STRENGTH = 5.0;
const vec3 OCCLUSION_TINT = vec3(0.5, 0.54, 0.68);

vec3 viewPositionAt(vec2 uv, float depth) {
  vec4 view = cameraProjectionInverse * vec4(vec3(uv, depth) * 2.0 - 1.0, 1.0);
  return view.xyz / view.w;
}

float interleavedGradientNoise(vec2 pixel) {
  return fract(52.9829189 * fract(dot(pixel, vec2(0.06711056, 0.00583715))));
}

float occlusionFrom(vec3 position, vec3 normal, vec2 sampleUv) {
  float sampleDepth = texture2D(depthTexture, sampleUv).r;
  if (sampleDepth >= 1.0) return 0.0;
  vec3 toSample = viewPositionAt(sampleUv, sampleDepth) - position;
  float distanceSquared = dot(toSample, toSample);
  float facing = max(0.0, dot(normal, toSample) * inversesqrt(distanceSquared + 0.0001) - 0.2);
  float falloff = max(0.0, 1.0 - distanceSquared / (OCCLUSION_RADIUS * OCCLUSION_RADIUS));
  return facing * falloff;
}

float occlusionAmount(vec2 uv) {
  float depth = texture2D(depthTexture, uv).r;
  if (depth >= 1.0) return 0.0;
  vec3 position = viewPositionAt(uv, depth);
  vec3 normal = decodeNormal(texture2D(normalIdTexture, uv));
  vec2 radiusUv = 0.5 * OCCLUSION_RADIUS * vec2(cameraProjection[0][0], cameraProjection[1][1]) / -position.z;
  float rotation = 6.2831853 * interleavedGradientNoise(gl_FragCoord.xy);
  float occlusion = 0.0;
  for (int index = 0; index < OCCLUSION_SAMPLES; index++) {
    float reach = (float(index) + 0.5) / float(OCCLUSION_SAMPLES);
    float angle = rotation + float(index) * 2.3999632;
    occlusion += occlusionFrom(position, normal, uv + vec2(cos(angle), sin(angle)) * radiusUv * reach);
  }
  float distanceFade = 1.0 - smoothstep(FADE_START_DISTANCE, FADE_END_DISTANCE, -position.z);
  return clamp(occlusion / float(OCCLUSION_SAMPLES) * OCCLUSION_STRENGTH, 0.0, 1.0) * distanceFade;
}

vec3 withOcclusion(vec3 color, vec2 uv) {
  return mix(color, color * OCCLUSION_TINT, occlusionAmount(uv));
}

const int TILT_SHIFT_TAPS = 12;
const float TILT_SHIFT_MAX_PIXELS = 9.0;

float tiltShiftBlurShare(vec2 uv) {
  return tiltShift * smoothstep(0.12, 0.42, abs(uv.y - 0.5));
}

vec3 tiltShiftedColor(vec2 uv, float blurShare) {
  vec3 sum = linearToOutputTexel(texture2D(colorTexture, uv)).rgb;
  float rotation = 6.2831853 * interleavedGradientNoise(gl_FragCoord.xy);
  for (int index = 0; index < TILT_SHIFT_TAPS; index++) {
    float reach = sqrt((float(index) + 0.5) / float(TILT_SHIFT_TAPS));
    float angle = rotation + float(index) * 2.3999632;
    vec2 offset = vec2(cos(angle), sin(angle)) * reach * blurShare * TILT_SHIFT_MAX_PIXELS / resolution;
    sum += linearToOutputTexel(texture2D(colorTexture, uv + offset)).rgb;
  }
  return sum / float(TILT_SHIFT_TAPS + 1);
}

vec3 sceneColorAt(vec2 uv, float blurShare) {
  if (blurShare < 0.01) return linearToOutputTexel(texture2D(colorTexture, uv)).rgb;
  return tiltShiftedColor(uv, blurShare);
}

const float INK_SURFACE_DARKENING = 0.38;

vec3 inkFor(vec3 gradedSurface) {
  return min(outlineColor, gradedSurface * INK_SURFACE_DARKENING);
}

void main() {
  float blurShare = tiltShiftBlurShare(vUv);
  vec3 gradedColor = colorGrade(withOcclusion(sceneColorAt(vUv, blurShare), vUv));
  float ink = outlineStrength(vUv) * (1.0 - blurShare);
  gl_FragColor = vec4(mix(gradedColor, inkFor(gradedColor), ink), 1.0);
}
`
