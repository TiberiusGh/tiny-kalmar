import { Color } from 'three'
import type { Footprint } from '../world/props'
import { mergedMesh, paintedGeometry, pick, withoutColors } from './meshParts'
import { LAND_TOP_RADIUS, levelsToHeight, localToDirection, unitsToLocal } from './projection'
import { capGeometry, polygonToUnits, wallGeometry, type UnitPoint } from './sphericalGeometry'
import { kalmarWorld, type KalmarBuilding } from './worldData'

const FACADE_PALETTE = ['#f0d9a8', '#e8c48f', '#f2e6cf', '#d99b80', '#e6d3bf', '#c9d4b4', '#f5efe2', '#e3b6a0']
const ROOF_PALETTE = ['#9a4a3a', '#7b3b32', '#5d5b5a', '#8c5a3c']
const LANDMARK_COLORS: Record<string, { facade: string; roof: string }> = {
  castle: { facade: '#ece6d6', roof: '#5f7f86' },
  cathedral: { facade: '#f1e8d0', roof: '#6e8f7d' },
}
const BUILDING_SINK_DEPTH = 0.3
const BUILDING_MAX_SEGMENT = 3
const ROOF_MAX_EDGE = 4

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

function footprintOf(building: KalmarBuilding): Footprint {
  const { outer } = polygonToUnits(building.polygon)
  const centre = outer.reduce((sum, point): UnitPoint => [sum[0] + point[0] / outer.length, sum[1] + point[1] / outer.length], [0, 0])
  const radius = Math.max(...outer.map((point) => Math.hypot(point[0] - centre[0], point[1] - centre[1])))
  return { position: localToDirection(unitsToLocal(centre[0], centre[1])).multiplyScalar(LAND_TOP_RADIUS), radius }
}

export function createBuildings() {
  const buildingParts = kalmarWorld.buildings.flatMap(buildingGeometries)
  return {
    meshes: [mergedMesh('kalmar-buildings', buildingParts, true)],
    collisionGeometries: withoutColors(buildingParts),
    footprints: kalmarWorld.buildings.map(footprintOf),
  }
}
