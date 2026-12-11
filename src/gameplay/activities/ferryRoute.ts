import { CatmullRomCurve3, Vector3 } from 'three'
import { LAND_TOP_RADIUS, SEA_RADIUS } from '../../kalmar/projection'
import type { UnitPoint } from '../../kalmar/sphericalGeometry'
import { placementMapping } from '../../kalmar/world/globe'
import { pockets } from '../../kalmar/world/layout'
import { PIER_END, PIER_START, PIER_WALKABLE_END } from '../../kalmar/world/pockets/beach/seaside'
import { HARBOUR_JETTY_END, HARBOUR_JETTY_START } from '../../kalmar/world/pockets/eketorp/harbour'

const JETTY_DECK_RADIUS = LAND_TOP_RADIUS + 0.05
const LANDING_INSET = 0.5
const BADET_BERTH: UnitPoint = [7.5, 0.6]
const EKETORP_WAYPOINTS: UnitPoint[] = [
  [-3.2, -8.9],
  [-5.2, -9.4],
  [-7.4, -7.9],
  [-6.9, -5.9],
  [-6.2, -5],
  [-5.2, -4.1],
]

const badet = placementMapping(pockets.badet)
const eketorp = placementMapping(pockets.eketorp)

const curve = new CatmullRomCurve3(
  [badet.directionAt(BADET_BERTH), ...EKETORP_WAYPOINTS.map((point) => eketorp.directionAt(point))].map((direction) => direction.multiplyScalar(SEA_RADIUS)),
  false,
  'centripetal',
)

export const ferryRouteLength = curve.getLength()

export function ferryDirectionAt(fraction: number) {
  return curve.getPointAt(Math.min(1, Math.max(0, fraction))).normalize()
}

function deckPosition(mapping: ReturnType<typeof placementMapping>, point: UnitPoint) {
  return mapping.directionAt(point).multiplyScalar(JETTY_DECK_RADIUS)
}

function insetFromEnd(start: UnitPoint, end: UnitPoint): UnitPoint {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1])
  return [end[0] + ((start[0] - end[0]) / length) * LANDING_INSET, end[1] + ((start[1] - end[1]) / length) * LANDING_INSET]
}

export interface Jetty {
  endDirection: Vector3
  endPosition: Vector3
  landingPosition: Vector3
  landingFacing: Vector3
}

function jetty(mapping: ReturnType<typeof placementMapping>, start: UnitPoint, end: UnitPoint, walkableEnd = end): Jetty {
  const landingPosition = deckPosition(mapping, insetFromEnd(start, walkableEnd))
  const endPosition = deckPosition(mapping, end)
  const up = landingPosition.clone().normalize()
  const landingFacing = landingPosition.clone().sub(endPosition)
  landingFacing.addScaledVector(up, -landingFacing.dot(up)).normalize()
  return { endDirection: mapping.directionAt(end), endPosition, landingPosition, landingFacing }
}

export const badetJetty = jetty(badet, PIER_START, PIER_END, PIER_WALKABLE_END)
export const olandJetty = jetty(eketorp, HARBOUR_JETTY_START, HARBOUR_JETTY_END)
