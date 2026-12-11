import { CatmullRomCurve3, MathUtils, Vector3 } from 'three'
import type { UnitPoint } from '../../../sphericalGeometry'

export interface TrackPose {
  point: UnitPoint
  height: number
}

export const COASTER_CENTRE: UnitPoint = [3.2, -3.0]
export const STATION_HEIGHT = 0.35
const LIFT_TOP_HEIGHT = 1.75
const OUTER_LAP = { along: 2.1, outward: 1.1 }
const INNER_LAP = { along: 1.35, outward: 0.5 }
const SQUARENESS = 3
const SAMPLE_COUNT = 200
const LIFT_START_FRACTION = 0.04
const LIFT_END_FRACTION = 0.16
const DESCENT_END_FRACTION = 0.97
const APPLE_FRACTION = 0.86
const DIP_HEIGHT = 0.14
const DIP_COUNT = 6

const centreDistance = Math.hypot(COASTER_CENTRE[0], COASTER_CENTRE[1])
export const OUTWARD: UnitPoint = [COASTER_CENTRE[0] / centreDistance, COASTER_CENTRE[1] / centreDistance]
export const ALONG: UnitPoint = [-OUTWARD[1], OUTWARD[0]]

function signedPower(value: number) {
  return Math.sign(value) * Math.abs(value) ** (2 / SQUARENESS)
}

function innerLapShare(fraction: number) {
  const intoInner = MathUtils.smoothstep(fraction, 0.17, 0.27)
  const backToOuter = MathUtils.smoothstep(fraction, 0.78, 0.88)
  return intoInner - backToOuter
}

function planPointAt(fraction: number): UnitPoint {
  const angle = -Math.PI / 2 + fraction * Math.PI * 4
  const share = innerLapShare(fraction)
  const along = MathUtils.lerp(OUTER_LAP.along, INNER_LAP.along, share) * signedPower(Math.cos(angle))
  const outward = MathUtils.lerp(OUTER_LAP.outward, INNER_LAP.outward, share) * signedPower(Math.sin(angle))
  return [COASTER_CENTRE[0] + ALONG[0] * along + OUTWARD[0] * outward, COASTER_CENTRE[1] + ALONG[1] * along + OUTWARD[1] * outward]
}

function heightAt(fraction: number) {
  if (fraction < LIFT_START_FRACTION || fraction > DESCENT_END_FRACTION) return STATION_HEIGHT
  if (fraction < LIFT_END_FRACTION)
    return MathUtils.lerp(STATION_HEIGHT, LIFT_TOP_HEIGHT, MathUtils.smoothstep(fraction, LIFT_START_FRACTION, LIFT_END_FRACTION))
  const descent = (fraction - LIFT_END_FRACTION) / (DESCENT_END_FRACTION - LIFT_END_FRACTION)
  const glide = MathUtils.lerp(LIFT_TOP_HEIGHT, STATION_HEIGHT, MathUtils.smootherstep(descent, 0, 1))
  return glide + DIP_HEIGHT * Math.sin(descent * Math.PI * DIP_COUNT) * Math.sin(descent * Math.PI)
}

const curve = new CatmullRomCurve3(
  Array.from({ length: SAMPLE_COUNT }, (_, index) => {
    const fraction = index / SAMPLE_COUNT
    const [east, north] = planPointAt(fraction)
    return new Vector3(east, north, heightAt(fraction))
  }),
  true,
  'centripetal',
)
const cumulativeLengths = curve.getLengths(SAMPLE_COUNT)

export const TRACK_LENGTH = cumulativeLengths[SAMPLE_COUNT]

function distanceAtFraction(fraction: number) {
  return cumulativeLengths[Math.round(fraction * SAMPLE_COUNT)]
}

export const LIFT_START_DISTANCE = distanceAtFraction(LIFT_START_FRACTION)
export const LIFT_END_DISTANCE = distanceAtFraction(LIFT_END_FRACTION)
export const APPLE_DISTANCE = distanceAtFraction(APPLE_FRACTION)
export const HIGHEST_HEIGHT = LIFT_TOP_HEIGHT

export function wrappedDistance(distance: number) {
  return ((distance % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH
}

export function trackPoseAt(distance: number): TrackPose {
  const point = curve.getPointAt(wrappedDistance(distance) / TRACK_LENGTH)
  return { point: [point.x, point.y], height: point.z }
}

export function trackPosesEvery(spacing: number) {
  const count = Math.ceil(TRACK_LENGTH / spacing)
  return Array.from({ length: count }, (_, index) => ({ distance: (index * TRACK_LENGTH) / count, pose: trackPoseAt((index * TRACK_LENGTH) / count) }))
}
