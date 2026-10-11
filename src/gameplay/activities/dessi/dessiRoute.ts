import { CatmullRomCurve3, Vector3 } from 'three'
import { LAND_TOP_RADIUS, SEA_RADIUS } from '../../../kalmar/projection'
import type { UnitPoint } from '../../../kalmar/sphericalGeometry'
import { placementMapping } from '../../../kalmar/world/globe'
import { pockets } from '../../../kalmar/world/layout'
import {
  FARJESTADEN_QUAY_HALF_SIZE,
  FARJESTADEN_QUAY_HEADING_DEGREES,
  farjestadenQuayCentre,
  FARJESTADEN_ROUTE_POINTS,
  MAINLAND_QUAY_CENTRE,
  MAINLAND_QUAY_HALF_SIZE,
  MAINLAND_QUAY_HEADING_DEGREES,
  MAINLAND_ROUTE_POINTS,
  pointAlongFrame,
} from '../../../kalmar/world/pockets/dessiBerths'

const MIDDLE_POINT_IN_BRIDGE_FRAME: UnitPoint = [3.7, -0.15]
const LANDING_LIFT = 0.1
const LANDING_DISTANCE_BEHIND_QUAY = 0.4
const FACING_PROBE_UNITS = 0.5

const bridgeMapping = placementMapping(pockets.olandsbron)
const farjestadenMapping = placementMapping(pockets.farjestaden)

const routeDirections = [
  ...MAINLAND_ROUTE_POINTS.map((point) => bridgeMapping.directionAt(point)),
  bridgeMapping.directionAt(MIDDLE_POINT_IN_BRIDGE_FRAME),
  ...FARJESTADEN_ROUTE_POINTS.map((point) => farjestadenMapping.directionAt(point)),
]

const curve = new CatmullRomCurve3(routeDirections.map((direction) => direction.clone().multiplyScalar(SEA_RADIUS)), false, 'centripetal')

export const dessiRouteLength = curve.getLength()

export interface QuayLanding {
  position: Vector3
  facing: Vector3
}

function clampFraction(fraction: number) {
  return Math.min(1, Math.max(0, fraction))
}

export function dessiDirectionAt(fraction: number) {
  return curve.getPointAt(clampFraction(fraction)).normalize()
}

export function dessiHeadingAt(fraction: number) {
  const up = dessiDirectionAt(fraction)
  const tangent = curve.getTangentAt(clampFraction(fraction))
  return tangent.addScaledVector(up, -tangent.dot(up)).normalize()
}

function pointBehindQuay(centre: UnitPoint, headingDegrees: number, halfLength: number): UnitPoint {
  return pointAlongFrame(centre, headingDegrees, -(halfLength + LANDING_DISTANCE_BEHIND_QUAY), 0)
}

function landing(mapping: ReturnType<typeof placementMapping>, point: UnitPoint, towardsWaterDegrees: number): QuayLanding {
  const position = mapping.directionAt(point).multiplyScalar(LAND_TOP_RADIUS + LANDING_LIFT)
  const radians = (towardsWaterDegrees * Math.PI) / 180
  const ahead = mapping.directionAt([point[0] + Math.cos(radians) * FACING_PROBE_UNITS, point[1] + Math.sin(radians) * FACING_PROBE_UNITS])
  const up = position.clone().normalize()
  const facing = ahead.sub(up.clone().multiplyScalar(ahead.dot(up))).normalize()
  return { position, facing }
}

export const mainlandLanding = landing(bridgeMapping, pointBehindQuay(MAINLAND_QUAY_CENTRE, MAINLAND_QUAY_HEADING_DEGREES, MAINLAND_QUAY_HALF_SIZE[0]), MAINLAND_QUAY_HEADING_DEGREES)
export const farjestadenLanding = landing(farjestadenMapping, pointBehindQuay(farjestadenQuayCentre(), FARJESTADEN_QUAY_HEADING_DEGREES, FARJESTADEN_QUAY_HALF_SIZE[0]), FARJESTADEN_QUAY_HEADING_DEGREES)
