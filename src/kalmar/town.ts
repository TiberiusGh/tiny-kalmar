import { BufferGeometry, Color, CylinderGeometry, Group, IcosahedronGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toonMaterial } from '../render/toonMaterial'
import type { Footprint } from '../world/props'
import { paintedGeometry } from './kalmarPlanet'
import { LAND_TOP_RADIUS, METRES_PER_UNIT, levelsToHeight, localToDirection, unitsToLocal } from './projection'
import { capGeometry, lineToUnits, polygonToUnits, ribbonGeometry, wallGeometry, type UnitPoint } from './sphericalGeometry'
import { kalmarWorld, type KalmarBuilding, type KalmarRoad, type LocalPoint } from './worldData'

const FACADE_PALETTE = ['#f0d9a8', '#e8c48f', '#f2e6cf', '#d99b80', '#e6d3bf', '#c9d4b4', '#f5efe2', '#e3b6a0']
const ROOF_PALETTE = ['#9a4a3a', '#7b3b32', '#5d5b5a', '#8c5a3c']
const LANDMARK_COLORS: Record<string, { facade: string; roof: string }> = {
  castle: { facade: '#ece6d6', roof: '#5f7f86' },
  cathedral: { facade: '#f1e8d0', roof: '#6e8f7d' },
}
const BUILDING_SINK_DEPTH = 0.3
const BUILDING_MAX_SEGMENT = 3
const ROOF_MAX_EDGE = 4

const ROAD_LAYER_HEIGHT: Record<string, number> = { secondary: 0.06, tertiary: 0.058, residential: 0.056, unclassified: 0.054 }
const MAJOR_ROAD_KINDS = ['secondary', 'tertiary', 'residential', 'unclassified', 'pedestrian', 'living_street']
const MAJOR_ROAD_MIN_WIDTH = 1.6
const PATH_MIN_WIDTH = 0.55
const ROAD_COLOR = new Color('#b9b2a5')
const PATH_COLOR = new Color('#e2d6bc')
const BRIDGE_COLOR = new Color('#8b7b66')
const SQUARE_COLOR = new Color('#cdbf9f')
const PARK_COLOR = new Color('#8fbf6a')
const WALL_COLOR = new Color('#a59a86')
const CITY_WALL_HEIGHT = 1.2
const CITY_WALL_THICKNESS = 0.8
const TRUNK_COLOR = new Color('#7a5a3c')
const LEAF_COLOR = new Color('#5f9d58')

function stableRandom(seed: number) {
  const value = Math.sin(seed * 12.9898) * 43758.5453
  return value - Math.floor(value)
}

function pick<T>(items: T[], seed: number) {
  return items[Math.floor(stableRandom(seed) * items.length)]
}

function buildingColors(building: KalmarBuilding) {
  const landmarkColors = building.landmark ? LANDMARK_COLORS[building.landmark] : undefined
  if (landmarkColors) return { facade: new Color(landmarkColors.facade), roof: new Color(landmarkColors.roof) }
  return { facade: new Color(pick(FACADE_PALETTE, building.id)), roof: new Color(pick(ROOF_PALETTE, building.id + 7)) }
}

function buildingGeometries(building: KalmarBuilding) {
  const { outer, holes } = polygonToUnits(building.polygon)
  const topRadius = LAND_TOP_RADIUS + levelsToHeight(building.levels)
  const bottomRadius = LAND_TOP_RADIUS - BUILDING_SINK_DEPTH
  const colors = buildingColors(building)
  const walls = [outer, ...holes].map((ring) => paintedGeometry(wallGeometry(ring, bottomRadius, topRadius, BUILDING_MAX_SEGMENT), colors.facade))
  const roof = paintedGeometry(capGeometry(outer, holes, topRadius, ROOF_MAX_EDGE), colors.roof)
  return [...walls, roof]
}

function roadWidth(road: KalmarRoad) {
  const width = road.widthMetres / METRES_PER_UNIT
  if (MAJOR_ROAD_KINDS.includes(road.kind)) return Math.max(width, MAJOR_ROAD_MIN_WIDTH)
  return Math.max(width, PATH_MIN_WIDTH)
}

function roadColor(road: KalmarRoad) {
  if (road.bridge) return BRIDGE_COLOR
  if (MAJOR_ROAD_KINDS.includes(road.kind)) return ROAD_COLOR
  return PATH_COLOR
}

function roadGeometry(road: KalmarRoad) {
  const layerHeight = road.bridge ? 0.08 : (ROAD_LAYER_HEIGHT[road.kind] ?? 0.05)
  const geometry = ribbonGeometry(lineToUnits(road.points), roadWidth(road), LAND_TOP_RADIUS + layerHeight, 2)
  return paintedGeometry(geometry, roadColor(road))
}

function areaGeometries(areas: { polygon: LocalPoint[][] }[], heightAboveLand: number, color: Color) {
  return areas.map((area) => {
    const { outer, holes } = polygonToUnits(area.polygon)
    return paintedGeometry(capGeometry(outer, holes, LAND_TOP_RADIUS + heightAboveLand, 2.5), color)
  })
}

function thickLineRing(line: UnitPoint[], thickness: number): UnitPoint[] {
  const halfThickness = thickness / 2
  const offsetSide = (side: number) =>
    line.map((point, index): UnitPoint => {
      const previous = line[Math.max(0, index - 1)]
      const next = line[Math.min(line.length - 1, index + 1)]
      const length = Math.hypot(next[0] - previous[0], next[1] - previous[1]) || 1
      const normal: UnitPoint = [-(next[1] - previous[1]) / length, (next[0] - previous[0]) / length]
      return [point[0] + normal[0] * halfThickness * side, point[1] + normal[1] * halfThickness * side]
    })
  return [...offsetSide(-1), ...offsetSide(1).reverse()]
}

function cityWallGeometries(line: LocalPoint[]) {
  const ring = thickLineRing(lineToUnits(line), CITY_WALL_THICKNESS)
  const signedArea = ring.reduce((total, point, index) => {
    const next = ring[(index + 1) % ring.length]
    return total + point[0] * next[1] - next[0] * point[1]
  }, 0)
  const outer = signedArea > 0 ? ring : [...ring].reverse()
  const topRadius = LAND_TOP_RADIUS + CITY_WALL_HEIGHT
  return [
    paintedGeometry(wallGeometry(outer, LAND_TOP_RADIUS - BUILDING_SINK_DEPTH, topRadius, 2), WALL_COLOR),
    paintedGeometry(capGeometry(outer, [], topRadius, 2), WALL_COLOR),
  ]
}

function surfaceFrame(point: LocalPoint) {
  const up = localToDirection(point)
  const position = up.clone().multiplyScalar(LAND_TOP_RADIUS)
  const orientation = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), up)
  return { position, orientation }
}

function treeGeometries(point: LocalPoint, seed: number) {
  const { position, orientation } = surfaceFrame(point)
  const scale = 0.8 + stableRandom(seed) * 0.5
  const placement = new Matrix4().compose(position, orientation, new Vector3(scale, scale, scale))
  const trunk = new CylinderGeometry(0.12, 0.16, 1.2, 6).toNonIndexed().translate(0, 0.6, 0)
  const crown = new IcosahedronGeometry(0.9, 0).translate(0, 1.7, 0)
  trunk.deleteAttribute('uv')
  crown.deleteAttribute('uv')
  return [paintedGeometry(trunk.applyMatrix4(placement), TRUNK_COLOR), paintedGeometry(crown.applyMatrix4(placement), LEAF_COLOR)]
}

function footprintOf(building: KalmarBuilding): Footprint {
  const { outer } = polygonToUnits(building.polygon)
  const centre = outer.reduce((sum, point): UnitPoint => [sum[0] + point[0] / outer.length, sum[1] + point[1] / outer.length], [0, 0])
  const radius = Math.max(...outer.map((point) => Math.hypot(point[0] - centre[0], point[1] - centre[1])))
  return { position: localToDirection(unitsToLocal(centre[0], centre[1])).multiplyScalar(LAND_TOP_RADIUS), radius }
}

function mergedMesh(name: string, geometries: BufferGeometry[], castShadow: boolean) {
  const mesh = new Mesh(mergeGeometries(geometries), toonMaterial({ vertexColors: true }))
  mesh.name = name
  mesh.castShadow = castShadow
  mesh.receiveShadow = true
  return mesh
}

function withoutColors(geometries: BufferGeometry[]) {
  return geometries.map((geometry) => {
    const stripped = geometry.clone()
    stripped.deleteAttribute('color')
    return stripped
  })
}

export function createKalmarTown() {
  const buildingParts = kalmarWorld.buildings.flatMap(buildingGeometries)
  const bridgeParts = kalmarWorld.roads.filter((road) => road.bridge).map(roadGeometry)
  const roadParts = kalmarWorld.roads.filter((road) => !road.bridge && MAJOR_ROAD_KINDS.includes(road.kind)).map(roadGeometry)
  const groundParts = [
    ...areaGeometries(kalmarWorld.parks, 0.02, PARK_COLOR),
    ...areaGeometries(kalmarWorld.squares, 0.035, SQUARE_COLOR),
    ...roadParts,
  ]
  const cityWallParts = kalmarWorld.walls.flatMap(cityWallGeometries)
  const treeParts = kalmarWorld.trees.flatMap((point, index) => treeGeometries(point, index + 1))

  const group = new Group()
  group.name = 'kalmar-town'
  group.add(
    mergedMesh('kalmar-buildings', buildingParts, true),
    mergedMesh('kalmar-ground', groundParts, false),
    mergedMesh('kalmar-bridges', bridgeParts, true),
    mergedMesh('kalmar-city-wall', cityWallParts, true),
    mergedMesh('kalmar-trees', treeParts, true),
  )

  return {
    group,
    collisionGeometries: withoutColors([...buildingParts, ...bridgeParts, ...cityWallParts, ...treeParts]),
    footprints: kalmarWorld.buildings.map(footprintOf),
    update: (_frame: { elapsedSeconds: number; characterPosition: Vector3 }) => {},
  }
}
