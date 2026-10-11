import { describe, expect, test } from 'vitest'
import type { OrientedFrame } from '../src/kalmar/buildings/orientedFrame'
import type { UnitPoint } from '../src/kalmar/sphericalGeometry'
import type { SolidFootprint } from '../src/kalmar/world/solidFootprints'
import { failureReport, pocketsUnderTest, type BuiltPocket } from './support/worldFixture'

const MAXIMUM_TOUCH = 0.06

function dot(first: UnitPoint, second: UnitPoint) {
  return first[0] * second[0] + first[1] * second[1]
}

function projectedHalfExtent(frame: OrientedFrame, axis: UnitPoint) {
  return frame.halfLength * Math.abs(dot(frame.alongAxis, axis)) + frame.halfWidth * Math.abs(dot(frame.acrossAxis, axis))
}

function overlapDepth(first: OrientedFrame, second: OrientedFrame) {
  const centreOffset: UnitPoint = [second.centre[0] - first.centre[0], second.centre[1] - first.centre[1]]
  const axes = [first.alongAxis, first.acrossAxis, second.alongAxis, second.acrossAxis]
  return Math.min(...axes.map((axis) => projectedHalfExtent(first, axis) + projectedHalfExtent(second, axis) - Math.abs(dot(centreOffset, axis))))
}

function describeSolid(solid: SolidFootprint) {
  return `${solid.kind}@${JSON.stringify(solid.frame.centre.map((value) => Number(value.toFixed(1))))}`
}

function overlapFailures(built: BuiltPocket) {
  const solids = built.parts.solids
  const failures: string[] = []
  solids.forEach((first, index) => {
    for (const second of solids.slice(index + 1)) {
      const depth = overlapDepth(first.frame, second.frame)
      if (depth > MAXIMUM_TOUCH) failures.push(`${built.id} ${describeSolid(first)} overlaps ${describeSolid(second)} by ${depth.toFixed(2)}`)
    }
  })
  return failures
}

describe.each(pocketsUnderTest().map((built) => [built.id, built] as const))('objects of %s', (_, built) => {
  test('separate objects do not overlap', () => {
    expect(failureReport('Overlapping objects', overlapFailures(built))).toBe('')
  })
})
