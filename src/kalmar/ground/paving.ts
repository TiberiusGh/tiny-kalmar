import { Color } from 'three'
import { paintedGeometry } from '../meshParts'
import { LAND_TOP_RADIUS } from '../projection'
import { capGeometry, polygonToUnits } from '../sphericalGeometry'
import { kalmarWorld, type LocalPolygon } from '../worldData'

const PAVING_MAX_EDGE = 1.5

function layerGeometries(polygons: LocalPolygon[], heightAboveLand: number, color: Color) {
  return polygons.map((polygon) => {
    const { outer, holes } = polygonToUnits(polygon)
    return paintedGeometry(capGeometry(outer, holes, LAND_TOP_RADIUS + heightAboveLand, PAVING_MAX_EDGE), color)
  })
}

export function pavingGeometries() {
  const parks = kalmarWorld.parks.map((park) => park.polygon)
  const squares = kalmarWorld.squares.map((square) => square.polygon)
  return [
    ...layerGeometries(kalmarWorld.parkEdges, 0.02, new Color('#7bb85a')),
    ...layerGeometries(parks, 0.04, new Color('#98d070')),
    ...layerGeometries(kalmarWorld.gravel, 0.06, new Color('#f1e6c8')),
    ...layerGeometries(kalmarWorld.kerbs, 0.08, new Color('#fff9ea')),
    ...layerGeometries(kalmarWorld.streets, 0.1, new Color('#cbc1ae')),
    ...layerGeometries(squares, 0.1, new Color('#ecd7a8')),
  ]
}
