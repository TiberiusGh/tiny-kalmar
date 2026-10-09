import rawWorld from './kalmar-world.json'

export type LocalPoint = [number, number]
export type LocalRing = LocalPoint[]
export type LocalPolygon = LocalRing[]

export interface KalmarBuilding {
  id: number
  polygon: LocalPolygon
  kind: string
  levels: number
  name?: string
  landmark?: string
}

export interface KalmarRoad {
  points: LocalPoint[]
  widthMetres: number
  kind: string
  bridge: boolean
  name?: string
}

export interface KalmarArea {
  polygon: LocalPolygon
  name?: string
}

export interface KalmarPlace {
  name: string
  kind: string
  position: LocalPoint
}

export interface KalmarShallowWater {
  outer: LocalPolygon[]
  inner: LocalPolygon[]
  foam: LocalPolygon[]
}

export interface KalmarWorld {
  attribution: string
  snapshot: string
  spawn: LocalPoint
  land: LocalPolygon[]
  water: LocalPolygon[]
  harbour: LocalPolygon
  buildings: KalmarBuilding[]
  roads: KalmarRoad[]
  squares: KalmarArea[]
  parks: KalmarArea[]
  walls: LocalPoint[][]
  trees: LocalPoint[]
  places: KalmarPlace[]
  streets: LocalPolygon[]
  kerbs: LocalPolygon[]
  gravel: LocalPolygon[]
  grassAreas: LocalPolygon[]
  parkEdges: LocalPolygon[]
  shallowWater: KalmarShallowWater
}

export const kalmarWorld = rawWorld as KalmarWorld
