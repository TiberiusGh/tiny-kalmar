import { buildWalkGraph } from '../../src/gameplay/walkGraph'
import { routeClearance } from '../../src/gameplay/routeClearance'
import { pockets, type Pocket } from '../../src/kalmar/world/layout'
import { pathRoutes } from '../../src/kalmar/world/pathRoutes'
import { testWorld } from './worldFixture'

let graph: ReturnType<typeof buildWalkGraph> | null = null
let clearance: ReturnType<typeof routeClearance> | null = null

export function worldClearance() {
  if (!clearance) clearance = routeClearance(testWorld().collider, testWorld().planet.surfacePosition)
  return clearance
}

export function clearedWalkGraph() {
  if (!graph) graph = buildWalkGraph(pathRoutes, Object.values<Pocket>(pockets), worldClearance())
  return graph
}
