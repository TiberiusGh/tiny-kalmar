import { MathUtils, Quaternion, Vector3, type Fog, type PerspectiveCamera } from 'three'

const ORBIT_RADIANS_PER_SECOND = 0.08
const PLANET_FILL_SHARE = 0.78
const CLEAR_VIEW_FOG_DISTANCE = 2000
const DOLLY_SECONDS = 2.6
const PLANET_AXIS = new Vector3(0, 1, 0)
const PLANET_CENTRE = new Vector3(0, 0, 0)

type Stage = 'orbiting' | 'dollying' | 'finished'

function easeInOut(progress: number) {
  return progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2
}

function distanceToFitPlanet(camera: PerspectiveCamera, planetRadius: number) {
  const verticalHalfAngle = MathUtils.degToRad(camera.fov / 2)
  const horizontalHalfAngle = Math.atan(Math.tan(verticalHalfAngle) * camera.aspect)
  const tighterHalfAngle = Math.min(verticalHalfAngle, horizontalHalfAngle)
  return planetRadius / Math.sin(tighterHalfAngle * PLANET_FILL_SHARE)
}

export function createIntroCamera(options: { planetRadius: number; fog: Fog; focus: Vector3 }) {
  const gameplayFog = { near: options.fog.near, far: options.fog.far }
  let stage: Stage = 'orbiting'
  let orbitAngle = 0
  let dollyElapsed = 0
  let onArrived = () => {}
  const dollyStart = { direction: new Vector3(), distance: 0, quaternion: new Quaternion() }

  function orbitDirection() {
    return options.focus.clone().normalize().applyAxisAngle(PLANET_AXIS, orbitAngle)
  }

  function placeInOrbit(camera: PerspectiveCamera) {
    camera.up.copy(PLANET_AXIS)
    camera.position.copy(orbitDirection()).multiplyScalar(distanceToFitPlanet(camera, options.planetRadius))
    camera.lookAt(PLANET_CENTRE)
  }

  function blendTowardGameplayCamera(camera: PerspectiveCamera) {
    const progress = easeInOut(Math.min(dollyElapsed / DOLLY_SECONDS, 1))
    const endDistance = camera.position.length()
    const endDirection = camera.position.clone().normalize()
    const turn = new Quaternion().setFromUnitVectors(dollyStart.direction, endDirection)
    const direction = dollyStart.direction.clone().applyQuaternion(new Quaternion().slerp(turn, progress))
    camera.position.copy(direction).multiplyScalar(MathUtils.lerp(dollyStart.distance, endDistance, progress))
    camera.quaternion.copy(dollyStart.quaternion).slerp(camera.quaternion.clone(), progress)
    options.fog.near = MathUtils.lerp(CLEAR_VIEW_FOG_DISTANCE, gameplayFog.near, progress)
    options.fog.far = MathUtils.lerp(CLEAR_VIEW_FOG_DISTANCE, gameplayFog.far, progress)
  }

  function update(deltaSeconds: number) {
    if (stage === 'orbiting') orbitAngle += ORBIT_RADIANS_PER_SECOND * deltaSeconds
    if (stage !== 'dollying') return
    dollyElapsed += deltaSeconds
    if (dollyElapsed < DOLLY_SECONDS) return
    stage = 'finished'
    onArrived()
  }

  function applyCamera(camera: PerspectiveCamera) {
    if (stage === 'finished') return
    if (stage === 'orbiting') {
      options.fog.near = CLEAR_VIEW_FOG_DISTANCE
      options.fog.far = CLEAR_VIEW_FOG_DISTANCE
      placeInOrbit(camera)
    } else {
      blendTowardGameplayCamera(camera)
    }
    camera.updateMatrixWorld()
  }

  function startDolly(camera: PerspectiveCamera, whenArrived: () => void) {
    placeInOrbit(camera)
    dollyStart.direction.copy(camera.position).normalize()
    dollyStart.distance = camera.position.length()
    dollyStart.quaternion.copy(camera.quaternion)
    onArrived = whenArrived
    stage = 'dollying'
  }

  return { update, applyCamera, startDolly, isActive: () => stage !== 'finished' }
}
