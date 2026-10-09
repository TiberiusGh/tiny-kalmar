import type { Vector3 } from 'three'
import type { GrassRoot } from '../../world/grass'
import type { Footprint } from '../../world/props'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { treeGeometriesAtDirection } from '../ground/trees'

export interface CityChunkParts {
  structure: TriangleSoup
  details: TriangleSoup
  trees: ReturnType<typeof treeGeometriesAtDirection>[]
  footprints: Footprint[]
  grassRoots: GrassRoot[]
  blockCentres: Vector3[]
}
