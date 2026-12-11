import { AdditiveBlending, BufferGeometry, DataTexture, Float32BufferAttribute, LinearFilter, Points, PointsMaterial, RGBAFormat, type Vector3 } from 'three'
import { lampGlowUniform } from './toonMaterial'

const HALO_TEXTURE_SIZE = 64
const HALO_WORLD_SIZE = 3.2
const HALO_COLOR = '#ffd28a'
const HALO_STRENGTH = 1
const VISIBLE_GLOW = 0.02

function radialGlowTexture() {
  const pixels = new Uint8Array(HALO_TEXTURE_SIZE * HALO_TEXTURE_SIZE * 4)
  for (let row = 0; row < HALO_TEXTURE_SIZE; row += 1) {
    for (let column = 0; column < HALO_TEXTURE_SIZE; column += 1) {
      const distanceFromCentre = Math.hypot(column + 0.5 - HALO_TEXTURE_SIZE / 2, row + 0.5 - HALO_TEXTURE_SIZE / 2) / (HALO_TEXTURE_SIZE / 2)
      const falloff = Math.max(0, 1 - distanceFromCentre) ** 1.3 * 0.7
      pixels.set([255, 255, 255, Math.round(falloff * 255)], (row * HALO_TEXTURE_SIZE + column) * 4)
    }
  }
  const texture = new DataTexture(pixels, HALO_TEXTURE_SIZE, HALO_TEXTURE_SIZE, RGBAFormat)
  texture.minFilter = LinearFilter
  texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export function createLampHalos(lampPositions: Vector3[]) {
  const geometry = new BufferGeometry()
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute(
      lampPositions.flatMap((position) => position.toArray()),
      3,
    ),
  )
  const material = new PointsMaterial({
    color: HALO_COLOR,
    map: radialGlowTexture(),
    size: HALO_WORLD_SIZE,
    sizeAttenuation: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  const halos = new Points(geometry, material)
  halos.name = 'lamp-halos'
  halos.frustumCulled = false

  function update() {
    material.opacity = lampGlowUniform.value * HALO_STRENGTH
    halos.visible = lampGlowUniform.value > VISIBLE_GLOW
  }

  return { object: halos, update }
}
