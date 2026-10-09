import { Color } from 'three'
import { paintedGeometry } from '../meshParts'
import { SEA_RADIUS } from '../projection'
import { capGeometry, polygonToUnits } from '../sphericalGeometry'
import { farsideFoamGeometries, farsideShallowGeometries } from '../farside/waterMeshes'
import { kalmarWorld, type LocalPolygon } from '../worldData'

const WATER_MAX_EDGE = 1.6

function bandGeometries(polygons: LocalPolygon[], heightAboveSea: number) {
  return polygons.map((polygon) => {
    const { outer, holes } = polygonToUnits(polygon)
    return capGeometry(outer, holes, SEA_RADIUS + heightAboveSea, WATER_MAX_EDGE)
  })
}

export function shallowWaterGeometries() {
  const { outer, inner } = kalmarWorld.shallowWater
  return [
    ...bandGeometries(outer, 0.02).map((geometry) => paintedGeometry(geometry, new Color('#66bab5'))),
    ...bandGeometries(inner, 0.035).map((geometry) => paintedGeometry(geometry, new Color('#8fd5c6'))),
    ...farsideShallowGeometries(),
  ]
}

export function foamGeometries() {
  return [...bandGeometries(kalmarWorld.shallowWater.foam, 0.05), ...farsideFoamGeometries()]
}
