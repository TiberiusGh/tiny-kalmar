import { BackSide, Color, Mesh, ShaderMaterial, SphereGeometry, Vector3, type Camera, type Scene } from 'three'

export const SKY_HORIZON_COLOR = new Color('#cdeee6')
const SKY_ZENITH_COLOR = new Color('#6cc4c2')
const CLOUD_LIGHT_COLOR = new Color('#fbfdf8')
const CLOUD_SHADE_COLOR = new Color('#c9e3e6')
const SKY_RADIUS = 300
const CLOUD_DRIFT_SPEED = 0.006

export interface SkyColors {
  horizon: Color
  zenith: Color
  cloudLight: Color
  cloudShade: Color
}

const skyVertexShader = /* glsl */ `
varying vec3 vDirection;

void main() {
  vDirection = normalize(position);
  vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * viewPosition;
}
`

const skyFragmentShader = /* glsl */ `
uniform vec3 up;
uniform vec3 horizonColor;
uniform vec3 zenithColor;
uniform vec3 cloudLightColor;
uniform vec3 cloudShadeColor;
uniform float time;

varying vec3 vDirection;

float skyHash(vec3 cell) {
  return fract(sin(dot(cell, vec3(127.1, 311.7, 74.7))) * 43758.5453);
}

float skyNoise(vec3 point) {
  vec3 cell = floor(point);
  vec3 blend = smoothstep(0.0, 1.0, fract(point));
  float bottomFront = mix(skyHash(cell), skyHash(cell + vec3(1.0, 0.0, 0.0)), blend.x);
  float bottomBack = mix(skyHash(cell + vec3(0.0, 0.0, 1.0)), skyHash(cell + vec3(1.0, 0.0, 1.0)), blend.x);
  float topFront = mix(skyHash(cell + vec3(0.0, 1.0, 0.0)), skyHash(cell + vec3(1.0, 1.0, 0.0)), blend.x);
  float topBack = mix(skyHash(cell + vec3(0.0, 1.0, 1.0)), skyHash(cell + vec3(1.0, 1.0, 1.0)), blend.x);
  return mix(mix(bottomFront, bottomBack, blend.z), mix(topFront, topBack, blend.z), blend.y);
}

float cloudDensity(vec3 direction) {
  vec3 drifted = direction * 3.2 + vec3(time, 0.0, time * 0.6);
  return skyNoise(drifted) * 0.6 + skyNoise(drifted * 2.3) * 0.3 + skyNoise(drifted * 5.1) * 0.1;
}

void main() {
  vec3 direction = normalize(vDirection);
  float elevation = dot(direction, normalize(up));
  vec3 sky = mix(horizonColor, zenithColor, smoothstep(-0.05, 0.75, elevation));

  float band = smoothstep(-0.02, 0.12, elevation) * (1.0 - smoothstep(0.55, 0.85, elevation));
  float density = cloudDensity(direction) * band;
  float body = step(0.54, density);
  float highlight = step(0.62, cloudDensity(direction + normalize(up) * 0.02) * band);
  float supported = step(0.58, cloudDensity(direction - normalize(up) * 0.035) * band);
  vec3 cloud = mix(cloudShadeColor * 0.88, cloudShadeColor, supported);
  cloud = mix(cloud, cloudLightColor, highlight);
  gl_FragColor = vec4(mix(sky, cloud, body), 1.0);
}
`

export function createSky(scene: Scene) {
  const material = new ShaderMaterial({
    uniforms: {
      up: { value: new Vector3(0, 1, 0) },
      horizonColor: { value: SKY_HORIZON_COLOR.clone() },
      zenithColor: { value: SKY_ZENITH_COLOR.clone() },
      cloudLightColor: { value: CLOUD_LIGHT_COLOR.clone() },
      cloudShadeColor: { value: CLOUD_SHADE_COLOR.clone() },
      time: { value: 0 },
    },
    vertexShader: skyVertexShader,
    fragmentShader: skyFragmentShader,
    side: BackSide,
    depthWrite: false,
    fog: false,
  })
  const dome = new Mesh(new SphereGeometry(SKY_RADIUS, 48, 24), material)
  dome.name = 'sky'
  dome.renderOrder = -1
  dome.frustumCulled = false
  scene.add(dome)

  function update(frame: { camera: Camera; up: Vector3; elapsedSeconds: number }) {
    dome.position.copy(frame.camera.position)
    material.uniforms.up.value.copy(frame.up)
    material.uniforms.time.value = frame.elapsedSeconds * CLOUD_DRIFT_SPEED
  }

  function setColors(colors: SkyColors) {
    material.uniforms.horizonColor.value.copy(colors.horizon)
    material.uniforms.zenithColor.value.copy(colors.zenith)
    material.uniforms.cloudLightColor.value.copy(colors.cloudLight)
    material.uniforms.cloudShadeColor.value.copy(colors.cloudShade)
  }

  return { update, setColors }
}
