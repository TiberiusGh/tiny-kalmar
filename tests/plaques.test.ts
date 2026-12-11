import { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import type { UnitPoint } from '../src/kalmar/sphericalGeometry'
import type { SceneEntity } from '../src/kalmar/world/sceneEntities'
import { failureReport, localPoint, pocketsUnderTest, type BuiltPocket } from './support/worldFixture'

const LANDMARK_KINDS = ['building', 'castle']
const LANDMARK_REACH = 4
const VERTEX_STRIDE = 9

function localVertices(built: BuiltPocket, entity: SceneEntity) {
  const points: UnitPoint[] = []
  for (let index = 0; index < entity.positions.length; index += VERTEX_STRIDE) {
    points.push(
      localPoint(built.pocket, new Vector3(entity.positions[index], entity.positions[index + 1], entity.positions[index + 2]).normalize()) as UnitPoint,
    )
  }
  return points
}

function centreOf(points: UnitPoint[]): UnitPoint {
  return [points.reduce((sum, point) => sum + point[0], 0) / points.length, points.reduce((sum, point) => sum + point[1], 0) / points.length]
}

function readableSideFailures(built: BuiltPocket) {
  const landmarkEntities = built.parts.entities.filter((entity) => LANDMARK_KINDS.includes(entity.kind)).map((entity) => localVertices(built, entity))
  const footprintCentres = built.parts.footprints.map((footprint) => [localPoint(built.pocket, footprint.position.clone().normalize()) as UnitPoint])
  const landmarks = [...landmarkEntities, ...footprintCentres]
  return built.parts.solids
    .filter((solid) => solid.kind === 'plaque')
    .flatMap((plaque) => {
      const [x, y] = plaque.frame.centre
      const distanceTo = (points: UnitPoint[]) => Math.min(...points.map((point) => Math.hypot(point[0] - x, point[1] - y)))
      const nearest = landmarks.reduce<UnitPoint[] | null>((best, points) => (best && distanceTo(best) <= distanceTo(points) ? best : points), null)
      if (!nearest || distanceTo(nearest) > LANDMARK_REACH) return []
      const centre = centreOf(nearest)
      const facesLandmark = (centre[0] - x) * plaque.frame.alongAxis[0] + (centre[1] - y) * plaque.frame.alongAxis[1] > 0
      return facesLandmark ? [`${built.id} plaque@${JSON.stringify(plaque.frame.centre)} faces its landmark instead of the visitors`] : []
    })
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))('plaques in %s', (_, built) => {
  test('face away from the landmark they describe', () => {
    expect(failureReport('Plaques facing the wrong way', readableSideFailures(built))).toBe('')
  })
})
