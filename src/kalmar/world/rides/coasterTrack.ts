import type { UnitPoint } from '../../sphericalGeometry'
import { TRACK_NODES, type TrackNode } from '../pockets/farjestaden/rollerCoaster'

export interface TrackPose {
  point: UnitPoint
  height: number
}

interface TrackSegment {
  from: TrackNode
  to: TrackNode
  length: number
}

const SLOWEST_SPEED = 0.5
const GRAVITY_PULL = 0.8

function segmentBetween(from: TrackNode, to: TrackNode): TrackSegment {
  return { from, to, length: Math.hypot(to.point[0] - from.point[0], to.point[1] - from.point[1], to.height - from.height) }
}

const segments = TRACK_NODES.map((node, index) => segmentBetween(node, TRACK_NODES[(index + 1) % TRACK_NODES.length]))
const highestNodeHeight = Math.max(...TRACK_NODES.map((node) => node.height))

export const TRACK_LENGTH = segments.reduce((total, segment) => total + segment.length, 0)

function poseOnSegment(segment: TrackSegment, distanceAlong: number): TrackPose {
  const fraction = distanceAlong / segment.length
  return {
    point: [segment.from.point[0] + (segment.to.point[0] - segment.from.point[0]) * fraction, segment.from.point[1] + (segment.to.point[1] - segment.from.point[1]) * fraction],
    height: segment.from.height + (segment.to.height - segment.from.height) * fraction,
  }
}

export function wrappedDistance(distance: number) {
  return ((distance % TRACK_LENGTH) + TRACK_LENGTH) % TRACK_LENGTH
}

export function poseAtDistance(distance: number): TrackPose {
  let remaining = wrappedDistance(distance)
  for (const segment of segments) {
    if (remaining <= segment.length) return poseOnSegment(segment, remaining)
    remaining -= segment.length
  }
  return poseOnSegment(segments[segments.length - 1], segments[segments.length - 1].length)
}

export function speedAtHeight(height: number) {
  return Math.sqrt(SLOWEST_SPEED ** 2 + 2 * GRAVITY_PULL * (highestNodeHeight - height))
}
