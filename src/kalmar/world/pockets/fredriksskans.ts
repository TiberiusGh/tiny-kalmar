import type { UnitPoint } from '../../sphericalGeometry'
import { addLane } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addCannon, addEarthwork, valleyAngleDegrees } from './fredriksskans/earthwork'
import { addFortFurniture, addMoundRamp, addSportsGround, addStoneGate, mountPoint } from './fredriksskans/yard'

const SLOTTET_ENTRANCE: UnitPoint = [4.4, 4]
const KATTRUMPAN_ENTRANCE: UnitPoint = [-3.4, 4.9]
const STENSO_ENTRANCE: UnitPoint = [0.7, -5.9]
const APPROACHES = [
  { entrance: SLOTTET_ENTRANCE, valleyAngle: valleyAngleDegrees(0) },
  { entrance: KATTRUMPAN_ENTRANCE, valleyAngle: valleyAngleDegrees(1) },
  { entrance: STENSO_ENTRANCE, valleyAngle: valleyAngleDegrees(3) },
]
const CENTRE: UnitPoint = [0, 0]

function build(parts: PocketParts) {
  addEarthwork(parts.structure)
  addCannon(parts.structure, 1)
  addCannon(parts.structure, 4)
  addSportsGround(parts)
  for (const { entrance, valleyAngle } of APPROACHES) {
    addLane(parts.details, [entrance, mountPoint(valleyAngle)], 0.7, 'gravel')
    addMoundRamp(parts.structure, valleyAngle)
  }
  addStoneGate(parts, KATTRUMPAN_ENTRANCE, mountPoint(APPROACHES[1].valleyAngle))
  addFortFurniture(parts, APPROACHES.map((approach) => approach.valleyAngle))
}

export const fredriksskans: PocketKit = {
  build,
  flatRadius: 7,
  waterBodies: [],
  places: {},
  walkRoutes: APPROACHES.map(({ entrance, valleyAngle }) => [entrance, mountPoint(valleyAngle), CENTRE]),
}
