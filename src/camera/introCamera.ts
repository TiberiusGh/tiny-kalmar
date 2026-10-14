import { MathUtils, Quaternion, Vector3, type Fog, type PerspectiveCamera } from 'three'

export const PLANET_FILL_SHARE = 0.72
const CLEAR_VIEW_FOG_DISTANCE = 2000
const ZOOM_SECONDS = 2.4
const SPIN_RADIANS_PER_SECOND = 0.12
const PLANET_CENTRE = new Vector3(0, 0, 0)

type Stage = 'overview' | 'zooming' | 'finished'

function easeInOut(progress: number) {
  return progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2
}

function distanceToFitPlanet(camera: PerspectiveCamera, planetRadius: number) {
  const verticalHalfAngle = MathUtils.degToRad(camera.fov / 2)
  const horizontalHalfAngle = Math.atan(Math.tan(verticalHalfAngle) * camera.aspect)
  const tighterHalfAngle = Math.min(verticalHalfAngle, horizontalHalfAngle)
  return planetRadius / Math.sin(tighterHalfAngle * PLANET_FILL_SHARE)
}

function screenUpOf(camera: PerspectiveCamera) {
  return new Vector3(0, 1, 0).applyQuaternion(camera.quaternion)
}

export function createIntroCamera(options: { planetRadius: number; fog: Fog }) {
  const gameplayFog = { near: options.fog.near, far: options.fog.far }
  let stage: Stage = 'overview'
  let zoomElapsed = 0
  let spinRadians = 0
  let spinAtZoomStart = 0
  let onArrived = () => {}

  function overviewPose(camera: PerspectiveCamera) {
    const gameplayDirection = camera.position.clone().normalize()
    const forwardOnScreen = screenUpOf(camera)
    camera.position.copy(gameplayDirection).multiplyScalar(distanceToFitPlanet(camera, options.planetRadius))
    camera.up.copy(forwardOnScreen)
    camera.lookAt(PLANET_CENTRE)
    return { direction: gameplayDirection, distance: camera.position.length(), quaternion: camera.quaternion.clone() }
  }

  function setFog(clearShare: number) {
    options.fog.near = MathUtils.lerp(gameplayFog.near, CLEAR_VIEW_FOG_DISTANCE, clearShare)
    options.fog.far = MathUtils.lerp(gameplayFog.far, CLEAR_VIEW_FOG_DISTANCE, clearShare)
  }

  function zoomTowardGameplayCamera(camera: PerspectiveCamera) {
    const gameplay = { direction: camera.position.clone().normalize(), distance: camera.position.length(), quaternion: camera.quaternion.clone(), up: camera.up.clone() }
    const overview = overviewPose(camera)
    const progress = easeInOut(Math.min(zoomElapsed / ZOOM_SECONDS, 1))
    const turn = new Quaternion().setFromUnitVectors(overview.direction, gameplay.direction)
    const direction = overview.direction.clone().applyQuaternion(new Quaternion().slerp(turn, progress))
    const distance = overview.distance * (gameplay.distance / overview.distance) ** progress
    camera.position.copy(direction).multiplyScalar(distance)
    camera.quaternion.copy(overview.quaternion).slerp(gameplay.quaternion, progress)
    camera.up.copy(gameplay.up)
    setFog(1 - progress)
  }

  function update(deltaSeconds: number) {
    if (stage !== 'zooming') return
    zoomElapsed += deltaSeconds
    if (zoomElapsed < ZOOM_SECONDS) return
    stage = 'finished'
    setFog(0)
    onArrived()
  }

  function applyCamera(camera: PerspectiveCamera) {
    if (stage === 'finished') return
    if (stage === 'overview') {
      const gameplayUp = camera.up.clone()
      overviewPose(camera)
      camera.up.copy(gameplayUp)
      setFog(1)
    } else {
      zoomTowardGameplayCamera(camera)
    }
    camera.updateMatrixWorld()
  }

  function startZoom(whenArrived: () => void) {
    onArrived = whenArrived
    spinAtZoomStart = MathUtils.euclideanModulo(spinRadians + Math.PI, Math.PI * 2) - Math.PI
    spinRadians = spinAtZoomStart
    stage = 'zooming'
  }

  function cameraYawStep(deltaSeconds: number) {
    const wantedSpin = stage === 'overview' ? spinRadians + SPIN_RADIANS_PER_SECOND * deltaSeconds : spinAtZoomStart * (1 - easeInOut(Math.min(zoomElapsed / ZOOM_SECONDS, 1)))
    const step = wantedSpin - spinRadians
    spinRadians = wantedSpin
    return step
  }

  return { update, applyCamera, startZoom, cameraYawStep, isActive: () => stage !== 'finished' }
}
