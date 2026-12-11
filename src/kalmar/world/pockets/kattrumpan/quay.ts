import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import { frameAt } from '../../decor'
import { SEA_LEVEL_HEIGHT } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import type { UnitPoint } from '../../../sphericalGeometry'
import { BASIN_POINTS, BASIN_RADII } from './basin'

const WALL_INSET = 0.3
const WALL_HALF_THICKNESS = 0.18
const WALL_BOTTOM = SEA_LEVEL_HEIGHT - 0.3
const WALL_TOP = 0.05
const SAMPLE_STEP = 0.7
const MAXIMUM_DISTANCE_FROM_CENTRE = 10.3
const CAP_STEPS = 9
const BOLLARD_EVERY = 4
const LADDER_EVERY = 11
const WALL_COLOR = new Color('#8f8a80')
const WALL_CAP_COLOR = new Color('#b9b3a5')
const BOLLARD_COLOR = new Color('#3f4a52')
const LADDER_COLOR = new Color('#5b6770')

interface ShorePoint {
  point: UnitPoint
  landwardNorth: number
}

function lerp(from: number, to: number, fraction: number) {
  return from + (to - from) * fraction
}

function chainSamples() {
  const samples: { centre: UnitPoint; radius: number }[] = []
  for (let segment = 0; segment < BASIN_POINTS.length - 1; segment++) {
    const [from, to] = [BASIN_POINTS[segment], BASIN_POINTS[segment + 1]]
    const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / SAMPLE_STEP)
    for (let step = 0; step < steps; step++) {
      const fraction = step / steps
      samples.push({
        centre: [lerp(from[0], to[0], fraction), lerp(from[1], to[1], fraction)],
        radius: lerp(BASIN_RADII[segment], BASIN_RADII[segment + 1], fraction),
      })
    }
  }
  samples.push({ centre: BASIN_POINTS[BASIN_POINTS.length - 1], radius: BASIN_RADII[BASIN_RADII.length - 1] })
  return samples
}

function shorePolyline(): ShorePoint[] {
  const samples = chainSamples()
  const wallRadius = (radius: number) => radius - WALL_INSET
  const northSide = samples.map((s): ShorePoint => ({ point: [s.centre[0], s.centre[1] + wallRadius(s.radius)], landwardNorth: 1 }))
  const south = samples.map((s): ShorePoint => ({ point: [s.centre[0], s.centre[1] - wallRadius(s.radius)], landwardNorth: -1 })).reverse()
  const tip = samples[samples.length - 1]
  const cap = Array.from({ length: CAP_STEPS - 1 }, (_, step): ShorePoint => {
    const angle = Math.PI / 2 - ((step + 1) / CAP_STEPS) * Math.PI
    return { point: [tip.centre[0] + Math.cos(angle) * wallRadius(tip.radius), tip.centre[1] + Math.sin(angle) * wallRadius(tip.radius)], landwardNorth: 0 }
  })
  return [...northSide, ...cap, ...south]
}

function isInsidePocket(point: UnitPoint) {
  return Math.hypot(point[0], point[1]) <= MAXIMUM_DISTANCE_FROM_CENTRE
}

function addWallPiece(parts: PocketParts, from: UnitPoint, to: UnitPoint) {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1])
  const heading = (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI
  const frame = frameAt([(from[0] + to[0]) / 2, (from[1] + to[1]) / 2], length / 2 + 0.08, WALL_HALF_THICKNESS, heading)
  asEntity('wall', () => prism(parts.structure, frame, WALL_BOTTOM, WALL_TOP, WALL_COLOR, WALL_CAP_COLOR))
}

function addBollard(parts: PocketParts, shorePoint: ShorePoint) {
  const landwardPoint: UnitPoint = [shorePoint.point[0] + shorePoint.landwardNorth * 0.0, shorePoint.point[1] + shorePoint.landwardNorth * 0.35]
  asEntity('bollard', () => prism(parts.structure, frameAt(landwardPoint, 0.09, 0.09), 0, 0.32, BOLLARD_COLOR, BOLLARD_COLOR))
}

function addLadder(parts: PocketParts, shorePoint: ShorePoint) {
  const waterwardPoint: UnitPoint = [shorePoint.point[0], shorePoint.point[1] - shorePoint.landwardNorth * 0.2]
  prism(parts.details, frameAt(waterwardPoint, 0.14, 0.03), WALL_BOTTOM + 0.15, 0.1, LADDER_COLOR, LADDER_COLOR)
}

export function addQuay(parts: PocketParts) {
  const shore = shorePolyline()
  shore.forEach((shorePoint, index) => {
    if (!isInsidePocket(shorePoint.point)) return
    const next = shore[index + 1]
    if (next && isInsidePocket(next.point)) addWallPiece(parts, shorePoint.point, next.point)
    if (shorePoint.landwardNorth === 0) return
    if (index % BOLLARD_EVERY === 2) addBollard(parts, shorePoint)
    if (index % LADDER_EVERY === 5) addLadder(parts, shorePoint)
  })
}
