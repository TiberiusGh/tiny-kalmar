import type { GrassRoot } from '../../world/grass'
import type { Footprint } from '../../world/props'
import { TriangleSoup } from '../buildings/triangleSoup'
import type { treeGeometriesAtDirection } from '../ground/trees'
import type { UnitPoint } from '../sphericalGeometry'

export interface WaterBodyDefinition {
  points: UnitPoint[]
  radii: number[]
}

export interface PlotParts {
  structure: TriangleSoup
  details: TriangleSoup
  trees: ReturnType<typeof treeGeometriesAtDirection>[]
  footprints: Footprint[]
  grassRoots: GrassRoot[]
}

export interface PlotKit {
  build(parts: PlotParts): void
  waterBodies: WaterBodyDefinition[]
}

export function emptyPlotParts(): PlotParts {
  return { structure: new TriangleSoup(), details: new TriangleSoup(), trees: [], footprints: [], grassRoots: [] }
}
