import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { builtParts } from '../src/kalmar/world/world'
import { pockets } from '../src/kalmar/world/layout'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'

const builtAllParts = Object.values(pockets).map((pocket) => builtParts(pocket))

function structureVertices(parts: ReturnType<typeof builtParts>) {
  const positions = parts.structure.toGeometry().getAttribute('position')
  return Array.from({ length: positions.count }, (_, index) => new Vector3().fromBufferAttribute(positions, index))
}

describe('chimney smoke emitters', () => {
  it('exist for some chimneys', () => {
    const chimneyTops = builtAllParts.flatMap((parts) => parts.signsOfLife.chimneyTops)
    expect(chimneyTops.length).toBeGreaterThan(0)
  })

  it('sit within a stack width of real chimney geometry above the ground', () => {
    for (const parts of builtAllParts) {
      const vertices = structureVertices(parts)
      for (const top of parts.signsOfLife.chimneyTops) {
        expect(top.length()).toBeGreaterThan(LAND_TOP_RADIUS)
        const nearest = Math.min(...vertices.map((vertex) => vertex.distanceTo(top)))
        expect(nearest).toBeLessThan(0.25)
      }
    }
  })
})

describe('waving flags', () => {
  const flagGeometries = builtAllParts.filter((parts) => !parts.signsOfLife.flags.isEmpty()).map((parts) => parts.signsOfLife.flags.toGeometry())

  it('routes flag cloth into the wind-weighted geometry', () => {
    expect(flagGeometries.length).toBeGreaterThan(0)
  })

  it('keeps the pole edge still and moves the free edge', () => {
    for (const geometry of flagGeometries) {
      const weights = Array.from(geometry.getAttribute('flagWindWeight').array as Float32Array)
      expect(Math.min(...weights)).toBe(0)
      expect(Math.max(...weights)).toBe(1)
    }
  })
})
