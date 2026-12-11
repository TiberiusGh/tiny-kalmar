import { LAND_TOP_RADIUS, SEA_RADIUS } from '../projection'
import { Vector3, type Color } from 'three'
import { constantHeight, flatCap, lathe, prism, surfacePoint, wallBand } from '../buildings/primitives'
import type { OrientedFrame } from '../buildings/orientedFrame'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { addFlagCloth } from './signsOfLife'

export const SEA_LEVEL_HEIGHT = SEA_RADIUS - LAND_TOP_RADIUS

export interface LocalSpace {
  headingDegrees: number
  baseHeight: number
  point(along: number, across: number): UnitPoint
  position(along: number, across: number, height: number): Vector3
  frame(along: number, across: number, halfLength: number, halfWidth: number): OrientedFrame
}

export interface BoxSpec {
  along: number
  across: number
  halfLength: number
  halfWidth: number
  bottom: number
  top: number
}

export function localSpace(origin: UnitPoint, headingDegrees = 0, baseHeight = 0): LocalSpace {
  const heading = (headingDegrees * Math.PI) / 180
  const alongAxis: UnitPoint = [Math.cos(heading), Math.sin(heading)]
  const acrossAxis: UnitPoint = [-alongAxis[1], alongAxis[0]]
  const point = (along: number, across: number): UnitPoint => [
    origin[0] + alongAxis[0] * along + acrossAxis[0] * across,
    origin[1] + alongAxis[1] * along + acrossAxis[1] * across,
  ]
  return {
    headingDegrees,
    baseHeight,
    point,
    position: (along, across, height) => surfacePoint(point(along, across), height + baseHeight),
    frame: (along, across, halfLength, halfWidth) => ({ centre: point(along, across), alongAxis, acrossAxis, halfLength, halfWidth }),
  }
}

export function segmentSpace(start: UnitPoint, end: UnitPoint) {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1])
  const headingDegrees = (Math.atan2(end[1] - start[1], end[0] - start[0]) * 180) / Math.PI
  return { length, space: localSpace(start, headingDegrees) }
}

export function segmentFrame(start: UnitPoint, end: UnitPoint, halfWidth: number): OrientedFrame {
  const { length, space } = segmentSpace(start, end)
  return space.frame(length / 2, 0, length / 2, halfWidth)
}

export function box(soup: TriangleSoup, space: LocalSpace, spec: BoxSpec, wallColor: Color, capColor = wallColor) {
  prism(
    soup,
    space.frame(spec.along, spec.across, spec.halfLength, spec.halfWidth),
    spec.bottom + space.baseHeight,
    spec.top + space.baseHeight,
    wallColor,
    capColor,
  )
}

export function post(soup: TriangleSoup, point: UnitPoint, radius: number, bottom: number, top: number, color: Color, segmentCount = 6) {
  lathe(
    soup,
    point,
    [
      { radius, height: bottom },
      { radius, height: top },
      { radius: 0, height: top + radius * 0.4 },
    ],
    segmentCount,
    color,
  )
}

export function dome(soup: TriangleSoup, point: UnitPoint, radius: number, bottom: number, color: Color, segmentCount = 6) {
  lathe(
    soup,
    point,
    [
      { radius, height: bottom },
      { radius: radius * 0.8, height: bottom + radius * 0.6 },
      { radius: 0, height: bottom + radius },
    ],
    segmentCount,
    color,
  )
}

const CUBOID_FACES = [
  [0, 1, 2, 3],
  [4, 5, 6, 7],
  [0, 1, 5, 4],
  [1, 2, 6, 5],
  [2, 3, 7, 6],
  [3, 0, 4, 7],
]
const SIDE_FACE_COUNT = 4

export function cuboid(soup: TriangleSoup, corners: Vector3[], color: Color, hasEndFaces = true) {
  const centre = corners.reduce((sum, corner) => sum.add(corner), new Vector3()).multiplyScalar(1 / corners.length)
  const faces = hasEndFaces ? CUBOID_FACES : CUBOID_FACES.slice(-SIDE_FACE_COUNT)
  for (const face of faces) {
    const [a, b, c, d] = face.map((cornerIndex) => corners[cornerIndex])
    const facing = a.clone().add(b).add(c).add(d).multiplyScalar(0.25).sub(centre)
    soup.addFacingTriangle(a, b, c, facing, color)
    soup.addFacingTriangle(a, c, d, facing, color)
  }
}

export function beam(soup: TriangleSoup, from: Vector3, to: Vector3, halfThickness: number, color: Color, hasEndFaces = false) {
  const direction = to.clone().sub(from).normalize()
  let reference = from.clone().normalize()
  if (Math.abs(reference.dot(direction)) > 0.95) reference = new Vector3(1, 0, 0)
  const sideways = direction.clone().cross(reference).normalize().multiplyScalar(halfThickness)
  const lifted = direction.clone().cross(sideways).normalize().multiplyScalar(halfThickness)
  const ring = (centre: Vector3) => [
    centre.clone().add(sideways).add(lifted),
    centre.clone().sub(sideways).add(lifted),
    centre.clone().sub(sideways).sub(lifted),
    centre.clone().add(sideways).sub(lifted),
  ]
  cuboid(soup, [...ring(from), ...ring(to)], color, hasEndFaces)
}

export function polygonBoard(
  soup: TriangleSoup,
  space: LocalSpace,
  outline: [number, number][],
  bottom: number,
  top: number,
  wallColor: Color,
  capColor = wallColor,
) {
  const ring = outline.map(([along, across]) => space.point(along, across))
  wallBand(soup, ring, constantHeight(bottom), constantHeight(top), wallColor)
  flatCap(soup, ring, top, capColor)
}

export function loft(
  soup: TriangleSoup,
  space: LocalSpace,
  lower: { outline: [number, number][]; height: number },
  upper: { outline: [number, number][]; height: number },
  color: Color,
  facesInward = false,
) {
  const direction = facesInward ? -1 : 1
  lower.outline.forEach((lowerStart, index) => {
    const next = (index + 1) % lower.outline.length
    const corners = [
      space.position(lowerStart[0], lowerStart[1], lower.height),
      space.position(lower.outline[next][0], lower.outline[next][1], lower.height),
      space.position(upper.outline[next][0], upper.outline[next][1], upper.height),
      space.position(upper.outline[index][0], upper.outline[index][1], upper.height),
    ]
    const middleHeight = (lower.height + upper.height) / 2
    const facing = corners
      .reduce((sum, corner) => sum.add(corner), new Vector3())
      .multiplyScalar(0.25)
      .sub(space.position(0, 0, middleHeight))
      .multiplyScalar(direction)
    soup.addFacingTriangle(corners[0], corners[1], corners[2], facing, color)
    soup.addFacingTriangle(corners[0], corners[2], corners[3], facing, color)
  })
}

export function scaledOutline(outline: [number, number][], scaleAlong: number, scaleAcross: number): [number, number][] {
  return outline.map(([along, across]) => [along * scaleAlong, across * scaleAcross])
}

export function seedFromPoint(point: UnitPoint) {
  return Math.floor((point[0] + 100) * 131 + (point[1] + 100) * 977)
}

export function flatRing(soup: TriangleSoup, space: LocalSpace, outer: [number, number][], inner: [number, number][], height: number, color: Color) {
  outer.forEach((_, index) => {
    const next = (index + 1) % outer.length
    const at = (outline: [number, number][], corner: number) => space.position(outline[corner][0], outline[corner][1], height)
    const [a, b, c, d] = [at(outer, index), at(outer, next), at(inner, next), at(inner, index)]
    soup.addOutwardTriangle(a, b, c, color)
    soup.addOutwardTriangle(a, c, d, color)
  })
}

export function rod(soup: TriangleSoup, from: Vector3, to: Vector3, radius: number, color: Color, sideCount = 5) {
  const direction = to.clone().sub(from).normalize()
  let reference = from.clone().normalize()
  if (Math.abs(reference.dot(direction)) > 0.95) reference = new Vector3(1, 0, 0)
  const firstSide = direction.clone().cross(reference).normalize()
  const secondSide = direction.clone().cross(firstSide).normalize()
  const offsets = Array.from({ length: sideCount }, (_, side) => {
    const angle = (side / sideCount) * Math.PI * 2
    return firstSide
      .clone()
      .multiplyScalar(Math.cos(angle) * radius)
      .add(secondSide.clone().multiplyScalar(Math.sin(angle) * radius))
  })
  offsets.forEach((offset, side) => {
    const next = offsets[(side + 1) % sideCount]
    const facing = offset.clone().add(next)
    const corners = [from.clone().add(offset), from.clone().add(next), to.clone().add(next), to.clone().add(offset)]
    soup.addFacingTriangle(corners[0], corners[1], corners[2], facing, color)
    soup.addFacingTriangle(corners[0], corners[2], corners[3], facing, color)
  })
}

export function rodPath(soup: TriangleSoup, points: Vector3[], radius: number, color: Color, sideCount = 5) {
  for (let index = 0; index < points.length - 1; index++) rod(soup, points[index], points[index + 1], radius, color, sideCount)
}

export function tiltedSlat(
  soup: TriangleSoup,
  space: LocalSpace,
  halfLength: number,
  lower: [number, number],
  upper: [number, number],
  thickness: number,
  color: Color,
) {
  const ring = (along: number) => [
    space.position(along, lower[0], lower[1]),
    space.position(along, upper[0], upper[1]),
    space.position(along, upper[0] - thickness, upper[1]),
    space.position(along, lower[0] - thickness, lower[1]),
  ]
  cuboid(soup, [...ring(-halfLength), ...ring(halfLength)], color)
}

export function doubleSidedQuad(soup: TriangleSoup, corners: Vector3[], color: Color) {
  const [a, b, c, d] = corners
  soup.addQuad(a, b, c, d, color)
  soup.addQuad(a, d, c, b, color)
}

export interface FlagCloth {
  hoist: Vector3
  outward: Vector3
  sideways: Vector3
  up: Vector3
  width: number
  height: number
}

export function wavyFlag(soup: TriangleSoup, cloth: FlagCloth, columnStops: number[], rowStops: number[], colorAt: (column: number, row: number) => Color) {
  const pointAt = (alongFraction: number, upFraction: number) => {
    const ripple = Math.sin(alongFraction * Math.PI * 2.2) * 0.06 * cloth.width * alongFraction
    const droop = alongFraction * alongFraction * 0.08 * cloth.height
    return cloth.hoist
      .clone()
      .addScaledVector(cloth.outward, alongFraction * cloth.width)
      .addScaledVector(cloth.sideways, ripple)
      .addScaledVector(cloth.up, upFraction * cloth.height - droop)
  }
  for (let column = 0; column < columnStops.length - 1; column++) {
    for (let row = 0; row < rowStops.length - 1; row++) {
      const corners = [
        pointAt(columnStops[column], rowStops[row]),
        pointAt(columnStops[column + 1], rowStops[row]),
        pointAt(columnStops[column + 1], rowStops[row + 1]),
        pointAt(columnStops[column], rowStops[row + 1]),
      ]
      const windWeights = [columnStops[column], columnStops[column + 1], columnStops[column + 1], columnStops[column]]
      addFlagCloth(soup, corners, windWeights, cloth.sideways, colorAt(column, row))
    }
  }
}
