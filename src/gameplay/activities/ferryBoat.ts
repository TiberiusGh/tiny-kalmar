import { Color, Group, Vector3 } from 'three'
import { mergedMesh } from '../../kalmar/meshParts'
import { TriangleSoup } from '../../kalmar/buildings/triangleSoup'
import { addBoat } from '../../kalmar/world/furnitureWater'
import { SEA_RADIUS } from '../../kalmar/projection'
import { tangentFrameMapping, withSurfaceMapping } from '../../kalmar/surfaceMapping'

const BOAT_LENGTH = 2.4
const HULL_COLOR = new Color('#2f6f9f')
const POLE_AXES = { up: new Vector3(0, 1, 0), east: new Vector3(1, 0, 0), north: new Vector3(0, 0, -1) }

export function createFerryBoat() {
  const soup = new TriangleSoup()
  withSurfaceMapping(tangentFrameMapping(POLE_AXES), () => addBoat(soup, [0, 0], 0, BOAT_LENGTH, HULL_COLOR))
  const hull = mergedMesh('ferry-boat', [soup.toGeometry()], true)
  hull.position.y = -SEA_RADIUS
  const boat = new Group()
  boat.name = 'ferry-boat-pivot'
  boat.add(hull)
  boat.visible = false
  return boat
}
