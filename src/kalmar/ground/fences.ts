import { BoxGeometry, Color, type BufferGeometry, type Vector3 } from 'three'
import { surfaceFrame } from '../../world/landSurface'
import { paintedGeometry } from '../meshParts'
import { directionAtOffset, type TangentFrame } from './tangentFrame'
import { terrainRadiusAt } from './terrain'

const FENCE_COLOR = new Color('#e9e2d0')
const POST_SPACING = 1
const POST_SIZE = { width: 0.12, height: 0.55 }
const POST_SINK_DEPTH = 0.05
const RAIL_HEIGHTS = [0.22, 0.42]
const RAIL_THICKNESS = 0.07

type OffsetPoint = [number, number]

function groundPoint(direction: Vector3) {
  return direction.clone().multiplyScalar(terrainRadiusAt(direction))
}

function offsetsAlong(start: OffsetPoint, end: OffsetPoint) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1])
  const pieceCount = Math.max(1, Math.round(length / POST_SPACING))
  return Array.from({ length: pieceCount + 1 }, (_, step): OffsetPoint => [
    start[0] + ((end[0] - start[0]) * step) / pieceCount,
    start[1] + ((end[1] - start[1]) * step) / pieceCount,
  ])
}

function paintedBox(size: [number, number, number], center: [number, number, number]) {
  const geometry = new BoxGeometry(...size).translate(...center).toNonIndexed()
  geometry.deleteAttribute('uv')
  return paintedGeometry(geometry, FENCE_COLOR)
}

function postGeometry(direction: Vector3, forward: Vector3) {
  const placement = surfaceFrame(groundPoint(direction), direction, forward)
  const post = paintedBox([POST_SIZE.width, POST_SIZE.height + POST_SINK_DEPTH, POST_SIZE.width], [0, (POST_SIZE.height - POST_SINK_DEPTH) / 2, 0])
  return post.applyMatrix4(placement)
}

function railGeometries(start: Vector3, end: Vector3) {
  const startPoint = groundPoint(start)
  const endPoint = groundPoint(end)
  const middle = startPoint.clone().add(endPoint).multiplyScalar(0.5)
  const up = middle.clone().normalize()
  const forward = endPoint.clone().sub(startPoint)
  const placement = surfaceFrame(middle, up, forward.clone().normalize())
  return RAIL_HEIGHTS.map((height) => paintedBox([RAIL_THICKNESS, RAIL_THICKNESS, forward.length()], [0, height, 0]).applyMatrix4(placement))
}

export function fenceGeometries(frame: TangentFrame, corners: OffsetPoint[]) {
  const geometries: BufferGeometry[] = []
  for (let cornerIndex = 0; cornerIndex < corners.length - 1; cornerIndex++) {
    const directions = offsetsAlong(corners[cornerIndex], corners[cornerIndex + 1]).map(([east, north]) => directionAtOffset(frame, east, north))
    directions.forEach((direction, step) => {
      const next = directions[Math.min(step + 1, directions.length - 1)]
      const previous = directions[Math.max(step - 1, 0)]
      geometries.push(postGeometry(direction, groundPoint(next).sub(groundPoint(previous))))
      if (step < directions.length - 1) geometries.push(...railGeometries(direction, next))
    })
  }
  return geometries
}
