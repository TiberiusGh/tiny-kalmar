import { Fog, PerspectiveCamera, Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { createIntroCamera } from '../src/camera/introCamera'

const PLANET_RADIUS = 26

function overviewCameraAfter(gameplayCameraPosition: Vector3) {
  const introCamera = createIntroCamera({ planetRadius: PLANET_RADIUS, fog: new Fog('#ffffff', 32, 90) })
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 500)
  camera.position.copy(gameplayCameraPosition)
  camera.lookAt(0, 0, 0)
  introCamera.applyCamera(camera, { up: new Vector3(0, 1, 0), heading: new Vector3(0, 0, -1) })
  return camera
}

describe('intro camera', () => {
  test('keeps the title globe still when the gameplay camera is knocked aside by an obstacle', () => {
    const openView = overviewCameraAfter(new Vector3(0, 26, 3))
    const knockedView = overviewCameraAfter(new Vector3(1.5, 25.2, 1))
    expect(knockedView.position.distanceTo(openView.position)).toBeLessThan(1e-6)
    expect(knockedView.quaternion.angleTo(openView.quaternion)).toBeLessThan(1e-6)
  })
})
