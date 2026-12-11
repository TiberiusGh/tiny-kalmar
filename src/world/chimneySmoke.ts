import {
  Color,
  DynamicDrawUsage,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  MathUtils,
  MeshBasicMaterial,
  Object3D,
  Vector3,
  type Scene,
} from 'three'

const PUFFS_PER_CHIMNEY = 5
const PUFF_LIFE_SECONDS = 7
const RISE_DISTANCE = 1.1
const DRIFT_DISTANCE = 0.5
const WIND_DIRECTION = new Vector3(0.8, 0.2, 0.55)
const SMALLEST_PUFF_RADIUS = 0.05
const LARGEST_PUFF_RADIUS = 0.2
const PEAK_OPACITY = 0.8
const FADE_IN_END = 0.12
const FADE_OUT_START = 0.45
const PUFF_COLOR = '#f1efea'

const PUFF_OPACITY_DECLARATIONS = `
attribute float puffOpacity;
varying float vPuffOpacity;
`

interface SmokeEmitter {
  top: Vector3
  up: Vector3
  drift: Vector3
  phaseOffset: number
}

function puffMaterial() {
  const material = new MeshBasicMaterial({ color: new Color(PUFF_COLOR), transparent: true, depthWrite: false })
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${PUFF_OPACITY_DECLARATIONS}`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPuffOpacity = puffOpacity;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPuffOpacity;')
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= vPuffOpacity;')
  }
  material.customProgramCacheKey = () => 'chimney-smoke-puff'
  return material
}

function emitterAt(top: Vector3, index: number): SmokeEmitter {
  const up = top.clone().normalize()
  const drift = WIND_DIRECTION.clone().projectOnPlane(up).normalize().multiplyScalar(DRIFT_DISTANCE)
  return { top, up, drift, phaseOffset: (index * 0.37) % 1 }
}

function puffOpacityAt(lifeFraction: number) {
  const fadeIn = MathUtils.smoothstep(lifeFraction, 0, FADE_IN_END)
  const fadeOut = 1 - MathUtils.smoothstep(lifeFraction, FADE_OUT_START, 1)
  return PEAK_OPACITY * fadeIn * fadeOut
}

export function createChimneySmoke(options: { scene: Scene; chimneyTops: Vector3[] }) {
  const emitters = options.chimneyTops.map(emitterAt)
  const puffCount = emitters.length * PUFFS_PER_CHIMNEY
  const opacities = new InstancedBufferAttribute(new Float32Array(puffCount), 1)
  opacities.setUsage(DynamicDrawUsage)
  const geometry = new IcosahedronGeometry(1, 0)
  geometry.setAttribute('puffOpacity', opacities)
  const mesh = new InstancedMesh(geometry, puffMaterial(), puffCount)
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.userData.excludeFromOutline = true
  options.scene.add(mesh)
  const placeholder = new Object3D()

  function placePuff(puffIndex: number, emitter: SmokeEmitter, lifeFraction: number) {
    placeholder.position
      .copy(emitter.top)
      .addScaledVector(emitter.up, lifeFraction * RISE_DISTANCE)
      .addScaledVector(emitter.drift, lifeFraction * lifeFraction)
    placeholder.scale.setScalar(MathUtils.lerp(SMALLEST_PUFF_RADIUS, LARGEST_PUFF_RADIUS, lifeFraction))
    placeholder.rotation.set(puffIndex, puffIndex * 2, 0)
    placeholder.updateMatrix()
    mesh.setMatrixAt(puffIndex, placeholder.matrix)
    opacities.setX(puffIndex, puffOpacityAt(lifeFraction))
  }

  function update(elapsedSeconds: number) {
    emitters.forEach((emitter, emitterIndex) => {
      for (let puff = 0; puff < PUFFS_PER_CHIMNEY; puff++) {
        const lifeFraction = (elapsedSeconds / PUFF_LIFE_SECONDS + emitter.phaseOffset + puff / PUFFS_PER_CHIMNEY) % 1
        placePuff(emitterIndex * PUFFS_PER_CHIMNEY + puff, emitter, lifeFraction)
      }
    })
    mesh.instanceMatrix.needsUpdate = true
    opacities.needsUpdate = true
  }

  return { mesh, update }
}
