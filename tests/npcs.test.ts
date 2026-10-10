import type { Vector3 } from 'three'
import { describe, expect, test } from 'vitest'
import { npcDefinitions } from '../src/gameplay/content'
import { findPlacement } from '../src/gameplay/placement'
import { surfaceDistance } from '../src/kalmar/world/globe'
import { placeDirection } from '../src/kalmar/world/places'
import { failureReport, testWorld } from './support/worldFixture'

const MAXIMUM_DISPLACEMENT = 1

function placements() {
  const { planet, builtPockets } = testWorld()
  const footprints = builtPockets.flatMap((built) => built.parts.footprints)
  const claimedPositions: Vector3[] = []
  return npcDefinitions.map((definition) => ({ definition, placement: findPlacement({ definition, planet, footprints, claimedPositions }) }))
}

describe('quest NPCs', () => {
  test('stand where their place says, not pushed away', () => {
    const failures = placements().flatMap(({ definition, placement }) => {
      const desired = placeDirection(definition.location.place, definition.location.offset)
      const displacement = surfaceDistance(desired, placement.direction)
      if (displacement <= MAXIMUM_DISPLACEMENT) return []
      return [`${definition.id} at ${definition.location.place} pushed ${displacement.toFixed(1)} units away (spot blocked or in water)`]
    })
    expect(failureReport('Displaced NPCs', failures)).toBe('')
  })

  test('walking NPCs keep their whole loop', () => {
    const failures = placements().flatMap(({ definition, placement }) => {
      if (definition.walkLoopRadius === undefined || placement.walkLoop) return []
      return [`${definition.id} wanted to roam but no open loop was found near ${definition.location.place}`]
    })
    expect(failureReport('Lost walk loops', failures)).toBe('')
  })
})
