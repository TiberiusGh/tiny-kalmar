import { describe, expect, test } from 'vitest'
import { placementMapping } from '../src/kalmar/world/globe'
import { distanceOutsidePaths } from '../src/kalmar/world/pathRoutes'
import type { SolidFootprint } from '../src/kalmar/world/solidFootprints'
import { shoreAt } from '../src/kalmar/world/water'
import { failureReport, pocketsUnderTest, type BuiltPocket } from './support/worldFixture'

const MINIMUM_SHORE_DISTANCE = 0.4
const MINIMUM_PATH_CLEARANCE = 0.1
const SIGN_KINDS = ['signpost', 'plaque']

function signProblem(built: BuiltPocket, sign: SolidFootprint) {
  const direction = placementMapping(built.pocket).directionAt(sign.frame.centre)
  const shore = shoreAt(direction)
  if (shore?.isWater) return 'stands in water'
  if (shore && shore.shoreDistance < MINIMUM_SHORE_DISTANCE) return `stands ${shore.shoreDistance.toFixed(2)} from the shore`
  if (distanceOutsidePaths(direction) < MINIMUM_PATH_CLEARANCE) return 'stands on a path'
  return null
}

function signFailures(built: BuiltPocket) {
  return built.parts.solids
    .filter((solid) => SIGN_KINDS.includes(solid.kind))
    .flatMap((sign) => {
      const problem = signProblem(built, sign)
      return problem ? [`${built.id} ${sign.kind}@${JSON.stringify(sign.frame.centre)} ${problem}`] : []
    })
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))('signs of %s', (_, built) => {
  test('signs stand on land beside the paths', () => {
    expect(failureReport('Misplaced signs', signFailures(built))).toBe('')
  })
})
