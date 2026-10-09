import type { Footprint } from '../world/props'
import { addCastle } from './buildings/castle'
import { addCathedral } from './buildings/cathedral'
import { addHouse } from './buildings/houses'
import { buildingStyles } from './buildings/palette'
import { TriangleSoup } from './buildings/triangleSoup'
import { mergedMesh } from './meshParts'
import { LAND_TOP_RADIUS, localToDirection, unitsToLocal } from './projection'
import { polygonToUnits, type UnitPoint } from './sphericalGeometry'
import { kalmarWorld, type KalmarBuilding } from './worldData'

function addBuilding(structure: TriangleSoup, details: TriangleSoup, building: KalmarBuilding, style: ReturnType<typeof buildingStyles>[number]) {
  const { outer } = polygonToUnits(building.polygon)
  if (building.landmark === 'castle') return addCastle(structure, details, outer)
  if (building.landmark === 'cathedral') return addCathedral(structure, details, outer)
  addHouse(structure, details, outer, style, { hasChimney: stableChance(building.id, 0.5), hasDoor: true })
}

function stableChance(seed: number, probability: number) {
  return Math.sin(seed * 78.233) * 0.5 + 0.5 < probability
}

function footprintOf(building: KalmarBuilding): Footprint {
  const { outer } = polygonToUnits(building.polygon)
  const centre = outer.reduce((sum, point): UnitPoint => [sum[0] + point[0] / outer.length, sum[1] + point[1] / outer.length], [0, 0])
  const radius = Math.max(...outer.map((point) => Math.hypot(point[0] - centre[0], point[1] - centre[1])))
  return { position: localToDirection(unitsToLocal(centre[0], centre[1])).multiplyScalar(LAND_TOP_RADIUS), radius }
}

export function createBuildings() {
  const structure = new TriangleSoup()
  const details = new TriangleSoup()
  const styles = buildingStyles(kalmarWorld.buildings)
  kalmarWorld.buildings.forEach((building, index) => addBuilding(structure, details, building, styles[index]))
  return {
    meshes: [mergedMesh('kalmar-buildings', [structure.toGeometry(), details.toGeometry()], true)],
    collisionGeometries: [structure.toCollisionGeometry()],
    footprints: kalmarWorld.buildings.map(footprintOf),
  }
}
