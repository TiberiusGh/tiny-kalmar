import type { Vector3 } from 'three'
import { addCastle } from './buildings/castle'
import { isInsideHall } from './buildings/castleHall'
import { castleLayout } from './buildings/castleLayout'
import { addCathedral } from './buildings/cathedral'
import { buildingFootprints, castleFootprints } from './buildings/footprints'
import { addHouse } from './buildings/houses'
import { buildingStyles } from './buildings/palette'
import { TriangleSoup } from './buildings/triangleSoup'
import { mergedMesh } from './meshParts'
import { polygonToUnits } from './sphericalGeometry'
import { kalmarWorld, type KalmarBuilding } from './worldData'

interface BuildingParts {
  structure: TriangleSoup
  details: TriangleSoup
  hallRoof: TriangleSoup
}

function outlineOf(building: KalmarBuilding) {
  return polygonToUnits(building.polygon).outer
}

function addBuilding(parts: BuildingParts, building: KalmarBuilding, style: ReturnType<typeof buildingStyles>[number]) {
  const outline = outlineOf(building)
  if (building.landmark === 'castle') return addCastle(parts.structure, parts.details, parts.hallRoof, outline)
  if (building.landmark === 'cathedral') return addCathedral(parts.structure, parts.details, outline)
  addHouse(parts.structure, parts.details, outline, style, { hasChimney: stableChance(building.id, 0.5), hasDoor: true })
}

function stableChance(seed: number, probability: number) {
  return Math.sin(seed * 78.233) * 0.5 + 0.5 < probability
}

function castleBuilding() {
  const castle = kalmarWorld.buildings.find((building) => building.landmark === 'castle')
  if (!castle) throw new Error('Kalmar world has no castle')
  return castle
}

function footprintsOf(building: KalmarBuilding) {
  if (building.landmark === 'castle') return castleFootprints(castleLayout(outlineOf(building)))
  return buildingFootprints(outlineOf(building))
}

export function createBuildings() {
  const parts: BuildingParts = { structure: new TriangleSoup(), details: new TriangleSoup(), hallRoof: new TriangleSoup() }
  const styles = buildingStyles(kalmarWorld.buildings)
  kalmarWorld.buildings.forEach((building, index) => addBuilding(parts, building, styles[index]))
  const hallRoofMesh = mergedMesh('kalmar-castle-hall-roof', [parts.hallRoof.toGeometry()], true)
  const hallFrame = castleLayout(outlineOf(castleBuilding())).hall.frame
  return {
    meshes: [mergedMesh('kalmar-buildings', [parts.structure.toGeometry(), parts.details.toGeometry()], true), hallRoofMesh],
    collisionGeometries: [parts.structure.toCollisionGeometry()],
    footprints: kalmarWorld.buildings.flatMap(footprintsOf),
    update: (frame: { characterPosition: Vector3 }) => {
      hallRoofMesh.visible = !isInsideHall(hallFrame, frame.characterPosition)
    },
  }
}
