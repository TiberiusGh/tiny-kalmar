import type { LocalPoint, LocalRing } from '../worldData'
import { distanceToSegment } from './localGeometry'

export interface Segment {
  start: LocalPoint
  end: LocalPoint
}

const CELL_KEY_STRIDE = 100003

export function ringEdges(ring: LocalRing): Segment[] {
  return ring.slice(0, -1).map((start, index) => ({ start, end: ring[index + 1] }))
}

export function segmentPieces(segment: Segment, maximumLengthMetres: number): Segment[] {
  const length = Math.hypot(segment.end[0] - segment.start[0], segment.end[1] - segment.start[1])
  const pieceCount = Math.max(1, Math.ceil(length / maximumLengthMetres))
  const pointAt = (step: number): LocalPoint => [
    segment.start[0] + ((segment.end[0] - segment.start[0]) * step) / pieceCount,
    segment.start[1] + ((segment.end[1] - segment.start[1]) * step) / pieceCount,
  ]
  return Array.from({ length: pieceCount }, (_, step) => ({ start: pointAt(step), end: pointAt(step + 1) }))
}

export function createSegmentIndex(segments: Segment[], cellSizeMetres: number) {
  const cells = new Map<number, Segment[]>()
  const cellKey = (cellEast: number, cellNorth: number) => cellEast * CELL_KEY_STRIDE + cellNorth
  const cellOf = (value: number) => Math.floor(value / cellSizeMetres)

  for (const segment of segments) {
    const firstEast = cellOf(Math.min(segment.start[0], segment.end[0]))
    const lastEast = cellOf(Math.max(segment.start[0], segment.end[0]))
    const firstNorth = cellOf(Math.min(segment.start[1], segment.end[1]))
    const lastNorth = cellOf(Math.max(segment.start[1], segment.end[1]))
    for (let cellEast = firstEast; cellEast <= lastEast; cellEast++) {
      for (let cellNorth = firstNorth; cellNorth <= lastNorth; cellNorth++) {
        const key = cellKey(cellEast, cellNorth)
        const cellSegments = cells.get(key) ?? []
        cellSegments.push(segment)
        cells.set(key, cellSegments)
      }
    }
  }

  function nearestDistance(point: LocalPoint, maximumDistanceMetres: number) {
    const reach = Math.ceil(maximumDistanceMetres / cellSizeMetres)
    const centerEast = cellOf(point[0])
    const centerNorth = cellOf(point[1])
    let nearest = Infinity
    for (let cellEast = centerEast - reach; cellEast <= centerEast + reach; cellEast++) {
      for (let cellNorth = centerNorth - reach; cellNorth <= centerNorth + reach; cellNorth++) {
        for (const segment of cells.get(cellKey(cellEast, cellNorth)) ?? []) {
          nearest = Math.min(nearest, distanceToSegment(point, segment.start, segment.end))
        }
      }
    }
    if (nearest > maximumDistanceMetres) return Infinity
    return nearest
  }

  return { nearestDistance }
}
