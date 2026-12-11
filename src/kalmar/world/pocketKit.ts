import type { Vector3 } from 'three'
import type { GrassRoot } from '../../world/grass'
import type { Footprint } from '../../world/props'
import { TriangleSoup } from '../buildings/triangleSoup'
import type { treeGeometriesAtDirection } from '../ground/trees'
import type { UnitPoint } from '../sphericalGeometry'
import type { BenchSeat } from './benchSeats'
import type { LaneRecord } from './laneRecords'
import type { SolidFootprint } from './solidFootprints'
import type { SceneEntity } from './sceneEntities'
import type { PavedArea } from './pavedAreas'
import { emptySignsOfLife, type SignsOfLife } from './signsOfLife'

export interface WaterBodyDefinition {
  points: UnitPoint[]
  radii: number[]
  closed?: boolean
  widensIntoOpenLand?: boolean
}

export interface SignLabel {
  text: string
  position: Vector3
  normal: Vector3
  up: Vector3
  width: number
  style: 'board' | 'plaque'
}

export interface PocketParts {
  structure: TriangleSoup
  painted: TriangleSoup
  details: TriangleSoup
  trees: ReturnType<typeof treeGeometriesAtDirection>[]
  footprints: Footprint[]
  grassRoots: GrassRoot[]
  interiorRoofs: InteriorRoof[]
  seats: BenchSeat[]
  labels: SignLabel[]
  solids: SolidFootprint[]
  lanes: LaneRecord[]
  entities: SceneEntity[]
  pavedAreas: PavedArea[]
  plants: TriangleSoup
  signsOfLife: SignsOfLife
}

export interface InteriorRoof {
  roof: TriangleSoup
  containsDirection(direction: Vector3): boolean
}

export interface PocketKit {
  build(parts: PocketParts): void
  flatRadius: number
  waterBodies: WaterBodyDefinition[]
  places: Record<string, UnitPoint>
  walkRoutes?: UnitPoint[][]
}

export function emptyPocketParts(): PocketParts {
  return {
    structure: new TriangleSoup(true),
    painted: new TriangleSoup(true),
    details: new TriangleSoup(),
    trees: [],
    footprints: [],
    grassRoots: [],
    interiorRoofs: [],
    seats: [],
    labels: [],
    solids: [],
    lanes: [],
    entities: [],
    pavedAreas: [],
    plants: new TriangleSoup(),
    signsOfLife: emptySignsOfLife(),
  }
}
