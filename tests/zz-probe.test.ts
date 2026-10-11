import { test } from 'vitest'
import { writeFileSync } from 'node:fs'
import { LAND_TOP_RADIUS } from '../src/kalmar/projection'
import { placementMapping, surfaceDistance } from '../src/kalmar/world/globe'
import { distanceOutsidePaths } from '../src/kalmar/world/pathRoutes'
import { terrainSampleAt } from '../src/kalmar/world/terrain'
import { shoreAt } from '../src/kalmar/world/water'
import { pocketsUnderTest } from './support/worldFixture'
const QUERIES: [string, [number, number]][] = JSON.parse(process.env.PROBE ?? '[]')
test('probe', () => {
  const lines: string[] = []
  for (const [id, centre] of QUERIES) {
    const built = pocketsUnderTest().find((candidate) => candidate.id === id)!
    const mapping = placementMapping(built.pocket)
    const good: string[] = []
    for (let dx = -1.5; dx <= 1.5; dx += 0.5) for (let dy = -1.5; dy <= 1.5; dy += 0.5) {
      const point: [number, number] = [Number((centre[0] + dx).toFixed(1)), Number((centre[1] + dy).toFixed(1))]
      const direction = mapping.directionAt(point)
      const shore = shoreAt(direction)
      if (shore?.isWater || (shore && shore.shoreDistance < 0.5)) continue
      if (Math.abs(terrainSampleAt(direction).radius - LAND_TOP_RADIUS) > 0.05) continue
      const path = distanceOutsidePaths(direction)
      if (path < 0.3) continue
      if (built.parts.footprints.some((f) => surfaceDistance(direction, f.position.clone().normalize()) < f.radius + 0.2)) continue
      const nearestSolid = Math.min(...built.parts.solids.map((s) => Math.hypot(s.frame.centre[0] - point[0], s.frame.centre[1] - point[1]) - Math.max(s.frame.halfLength, s.frame.halfWidth)))
      if (nearestSolid < 0.3) continue
      good.push(`[${point.join(', ')}] path=${path.toFixed(1)}`)
    }
    lines.push(`${id} near ${JSON.stringify(centre)}: ${good.join(' | ')}`)
  }
  writeFileSync('/private/tmp/claude-501/-Users-tiberius-Developer-Playground-rea/79c37ee4-1110-4e22-a08d-1add01f12b6b/scratchpad/probe.txt', lines.join('\n'))
})
