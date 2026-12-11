import { BufferGeometry, Float32BufferAttribute, Points, PointsMaterial, Vector3 } from 'three'
import { createSeededRandom } from '../world/seededRandom'

const FLAKE_COUNT = 1400
const VOLUME_SIZE = 26
const FALL_SPEED = 0.9
const DRIFT_SPEED = 0.35
const FLAKE_SIZE = 0.09
const SNOWFALL_SEED = 2203

export function wrappedIntoVolume(offset: number, volumeSize = VOLUME_SIZE) {
  const half = volumeSize / 2
  return ((((offset + half) % volumeSize) + volumeSize) % volumeSize) - half
}

function sidewaysOf(up: Vector3) {
  const helper = Math.abs(up.z) < 0.95 ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0)
  return new Vector3().crossVectors(up, helper).normalize()
}

export function createSnowfall() {
  const random = createSeededRandom(SNOWFALL_SEED)
  const offsets = Array.from({ length: FLAKE_COUNT }, () =>
    new Vector3(random.range(-0.5, 0.5), random.range(-0.5, 0.5), random.range(-0.5, 0.5)).multiplyScalar(VOLUME_SIZE),
  )
  const driftPhases = offsets.map(() => random.range(0, Math.PI * 2))
  const positions = new Float32BufferAttribute(new Float32Array(FLAKE_COUNT * 3), 3)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', positions)
  const flakes = new Points(
    geometry,
    new PointsMaterial({ color: '#f4f8ff', size: FLAKE_SIZE, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false }),
  )
  flakes.name = 'snowfall'
  flakes.frustumCulled = false

  function moveFlake(offset: Vector3, index: number, fall: Vector3, side: Vector3, elapsedSeconds: number, deltaSeconds: number) {
    offset.addScaledVector(fall, FALL_SPEED * deltaSeconds)
    offset.addScaledVector(side, Math.sin(elapsedSeconds * 0.8 + driftPhases[index]) * DRIFT_SPEED * deltaSeconds)
    offset.set(wrappedIntoVolume(offset.x), wrappedIntoVolume(offset.y), wrappedIntoVolume(offset.z))
  }

  function update(frame: { centre: Vector3; up: Vector3; elapsedSeconds: number; deltaSeconds: number }) {
    const fall = frame.up.clone().negate()
    const side = sidewaysOf(frame.up)
    offsets.forEach((offset, index) => {
      moveFlake(offset, index, fall, side, frame.elapsedSeconds, frame.deltaSeconds)
      positions.setXYZ(index, frame.centre.x + offset.x, frame.centre.y + offset.y, frame.centre.z + offset.z)
    })
    positions.needsUpdate = true
  }

  return { object: flakes, update }
}
