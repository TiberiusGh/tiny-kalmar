import type { Color, Vector3 } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { surfacePoint } from './primitives'
import type { TriangleSoup } from './triangleSoup'

export interface WallSurface {
  length: number
  alongDirection: Vector3
  outwardDirection: Vector3
  pointAt(fraction: number, height: number, outset: number): Vector3
}

export interface WallBoxSpec {
  centreFraction: number
  width: number
  bottom: number
  height: number
  backOutset: number
  frontOutset: number
  isSolid?: boolean
}

export function wallSurface(start: UnitPoint, end: UnitPoint): WallSurface {
  const startPoint = surfacePoint(start, 0)
  const endPoint = surfacePoint(end, 0)
  const chord = endPoint.clone().sub(startPoint)
  const outwardDirection = chord.clone().cross(startPoint.clone().lerp(endPoint, 0.5).normalize()).normalize()
  return {
    length: Math.hypot(end[0] - start[0], end[1] - start[1]),
    alongDirection: chord.clone().normalize(),
    outwardDirection,
    pointAt(fraction, height, outset) {
      const base = startPoint.clone().lerp(endPoint, fraction)
      return base.clone().addScaledVector(base.clone().normalize(), height).addScaledVector(outwardDirection, outset)
    },
  }
}

function facingQuad(soup: TriangleSoup, corners: Vector3[], facing: Vector3, color: Color) {
  soup.addFacingTriangle(corners[0], corners[1], corners[2], facing, color)
  soup.addFacingTriangle(corners[0], corners[2], corners[3], facing, color)
}

export function wallPanel(
  soup: TriangleSoup,
  wall: WallSurface,
  centreFraction: number,
  width: number,
  bottom: number,
  height: number,
  outset: number,
  color: Color,
) {
  const halfFraction = width / 2 / wall.length
  const [left, right] = [centreFraction - halfFraction, centreFraction + halfFraction]
  const corners = [
    wall.pointAt(left, bottom, outset),
    wall.pointAt(right, bottom, outset),
    wall.pointAt(right, bottom + height, outset),
    wall.pointAt(left, bottom + height, outset),
  ]
  facingQuad(soup, corners, wall.outwardDirection, color)
}

export function wallBox(soup: TriangleSoup, wall: WallSurface, spec: WallBoxSpec, color: Color) {
  const halfFraction = spec.width / 2 / wall.length
  const [left, right] = [spec.centreFraction - halfFraction, spec.centreFraction + halfFraction]
  const top = spec.bottom + spec.height
  const at = (fraction: number, height: number, outset: number) => wall.pointAt(fraction, height, outset)
  const up = wall.pointAt(spec.centreFraction, 1, 0).sub(wall.pointAt(spec.centreFraction, 0, 0))
  facingQuad(
    soup,
    [at(left, spec.bottom, spec.frontOutset), at(right, spec.bottom, spec.frontOutset), at(right, top, spec.frontOutset), at(left, top, spec.frontOutset)],
    wall.outwardDirection,
    color,
  )
  facingQuad(
    soup,
    [at(left, top, spec.backOutset), at(right, top, spec.backOutset), at(right, top, spec.frontOutset), at(left, top, spec.frontOutset)],
    up,
    color,
  )
  if (!spec.isSolid) return
  facingQuad(
    soup,
    [at(left, spec.bottom, spec.backOutset), at(left, spec.bottom, spec.frontOutset), at(left, top, spec.frontOutset), at(left, top, spec.backOutset)],
    wall.alongDirection.clone().negate(),
    color,
  )
  facingQuad(
    soup,
    [at(right, spec.bottom, spec.backOutset), at(right, spec.bottom, spec.frontOutset), at(right, top, spec.frontOutset), at(right, top, spec.backOutset)],
    wall.alongDirection,
    color,
  )
  facingQuad(
    soup,
    [
      at(left, spec.bottom, spec.backOutset),
      at(right, spec.bottom, spec.backOutset),
      at(right, spec.bottom, spec.frontOutset),
      at(left, spec.bottom, spec.frontOutset),
    ],
    up.clone().negate(),
    color,
  )
}

export function wallUp(wall: WallSurface, fraction: number) {
  return wall.pointAt(fraction, 1, 0).sub(wall.pointAt(fraction, 0, 0))
}

export function wallFacet(soup: TriangleSoup, wall: WallSurface, corners: [number, number, number][], facing: Vector3, color: Color) {
  facingQuad(
    soup,
    corners.map(([fraction, height, outset]) => wall.pointAt(fraction, height, outset)),
    facing,
    color,
  )
}

export function localWallSurface(centre: UnitPoint, facing: UnitPoint, halfSpan: number): WallSurface {
  const along: UnitPoint = [-facing[1], facing[0]]
  const start: UnitPoint = [centre[0] - along[0] * halfSpan, centre[1] - along[1] * halfSpan]
  const end: UnitPoint = [centre[0] + along[0] * halfSpan, centre[1] + along[1] * halfSpan]
  return wallSurface(start, end)
}
