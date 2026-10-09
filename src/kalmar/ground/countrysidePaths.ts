import { Color, type Vector3 } from 'three'
import { createSeededRandom } from '../../world/seededRandom'
import { localToUnits, unitsToDirection } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import { kalmarWorld, type LocalPoint } from '../worldData'
import { groundPatchGeometry } from './groundPatch'
import { isTownLandAt, isWaterAt } from './terrain'

export interface CountrysidePath {
  points: UnitPoint[]
  directions: Vector3[]
}

const PATH_COLOR = new Color('#dcc08f')
const PATH_WIDTH_UNITS = 1
const PATH_LIFT = 0.05
const STEP_UNITS = 1.2
const STEP_COUNT = 22
const WANDER_RADIANS = 0.3
const WANDER_RHYTHM = 0.6
const LANDING_PROBE_METRES = 30
const DECK_OVERLAP_UNITS = 0.5
const PATH_SEED = 6101
const LANDING_MERGE_METRES = 80

function bridgeEnds(points: LocalPoint[]) {
  const last = points[points.length - 1]
  const beforeLast = points[points.length - 2]
  const first = points[0]
  const second = points[1]
  return [
    { end: last, inner: beforeLast },
    { end: first, inner: second },
  ]
}

function landsOnCountryside(end: LocalPoint, inner: LocalPoint) {
  const length = Math.hypot(end[0] - inner[0], end[1] - inner[1]) || 1
  const probe: LocalPoint = [end[0] + ((end[0] - inner[0]) / length) * LANDING_PROBE_METRES, end[1] + ((end[1] - inner[1]) / length) * LANDING_PROBE_METRES]
  return [end, probe].every((point) => !isWaterAt(point) && !isTownLandAt(point))
}

function wanderingPath(end: LocalPoint, inner: LocalPoint, phase: number): CountrysidePath {
  const [endEast, endNorth] = localToUnits(end)
  const [innerEast, innerNorth] = localToUnits(inner)
  let heading = Math.atan2(endNorth - innerNorth, endEast - innerEast)
  const points: UnitPoint[] = [[endEast - Math.cos(heading) * DECK_OVERLAP_UNITS, endNorth - Math.sin(heading) * DECK_OVERLAP_UNITS]]
  for (let step = 0; step < STEP_COUNT; step++) {
    const previous = points[points.length - 1]
    heading += WANDER_RADIANS * Math.sin(phase + step * WANDER_RHYTHM)
    points.push([previous[0] + Math.cos(heading) * STEP_UNITS, previous[1] + Math.sin(heading) * STEP_UNITS])
  }
  return { points, directions: points.map(([east, north]) => unitsToDirection(east, north)) }
}

function withoutNearbyLandings(landings: { end: LocalPoint; inner: LocalPoint }[]) {
  const kept: { end: LocalPoint; inner: LocalPoint }[] = []
  for (const landing of landings) {
    const isNearKept = kept.some((other) => Math.hypot(landing.end[0] - other.end[0], landing.end[1] - other.end[1]) < LANDING_MERGE_METRES)
    if (!isNearKept) kept.push(landing)
  }
  return kept
}

export function landingPaths(): CountrysidePath[] {
  const random = createSeededRandom(PATH_SEED)
  const landings = kalmarWorld.roads
    .filter((road) => road.bridge)
    .flatMap((road) => bridgeEnds(road.points))
    .filter(({ end, inner }) => landsOnCountryside(end, inner))
  return withoutNearbyLandings(landings).map(({ end, inner }) => wanderingPath(end, inner, random.range(0, Math.PI * 2)))
}

export function pathNormal(path: CountrysidePath, index: number): UnitPoint {
  const previous = path.points[Math.max(0, index - 1)]
  const next = path.points[Math.min(path.points.length - 1, index + 1)]
  const length = Math.hypot(next[0] - previous[0], next[1] - previous[1]) || 1
  return [-(next[1] - previous[1]) / length, (next[0] - previous[0]) / length]
}

export function pathGeometry(path: CountrysidePath) {
  return groundPatchGeometry({
    directionAt: (acrossFraction, alongFraction) => {
      const index = Math.round(alongFraction * (path.points.length - 1))
      const [east, north] = path.points[index]
      const [normalEast, normalNorth] = pathNormal(path, index)
      const offset = (acrossFraction - 0.5) * PATH_WIDTH_UNITS
      return unitsToDirection(east + normalEast * offset, north + normalNorth * offset)
    },
    acrossSteps: 1,
    alongSteps: path.points.length - 1,
    lift: PATH_LIFT,
    color: PATH_COLOR,
  })
}
