import { Color, Vector3 } from 'three'
import { flatCap } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'
import { loft, type LocalSpace } from './propShapes'

const WHEEL_SEGMENTS = 8
export const TYRE_COLOR = new Color('#2b2f35')
export const HUBCAP_COLOR = new Color('#c9cdd2')
const HUBCAP_PROUD = 0.005
const HUBCAP_RADIUS_SCALE = 0.6
export const GLASS_COLOR = new Color('#5d86a8')
export const TRIM_COLOR = new Color('#3a3d44')
export const HEADLIGHT_COLOR = new Color('#fff3c4')
export const TAIL_LIGHT_COLOR = new Color('#c8353a')

export function roundedOutline(halfLength: number, halfWidth: number, cornerRadius: number, cornerSegments = 2): UnitPoint[] {
  return endRoundedOutline(halfLength, halfWidth, { front: cornerRadius, rear: cornerRadius }, cornerSegments)
}

export function endRoundedOutline(halfLength: number, halfWidth: number, cornerRadii: { front: number; rear: number }, cornerSegments = 2): UnitPoint[] {
  const corners = [
    { alongSign: 1, acrossSign: 1, radius: cornerRadii.front, baseDegrees: 0 },
    { alongSign: -1, acrossSign: 1, radius: cornerRadii.rear, baseDegrees: 90 },
    { alongSign: -1, acrossSign: -1, radius: cornerRadii.rear, baseDegrees: 180 },
    { alongSign: 1, acrossSign: -1, radius: cornerRadii.front, baseDegrees: 270 },
  ]
  const points: UnitPoint[] = []
  for (const corner of corners) {
    const cornerAlong = corner.alongSign * (halfLength - corner.radius)
    const cornerAcross = corner.acrossSign * (halfWidth - corner.radius)
    for (let step = 0; step <= cornerSegments; step++) {
      const radians = ((corner.baseDegrees + (90 / cornerSegments) * step) * Math.PI) / 180
      points.push([cornerAlong + Math.cos(radians) * corner.radius, cornerAcross + Math.sin(radians) * corner.radius])
    }
  }
  return points
}

export function offsetOutline(outline: UnitPoint[], alongOffset: number): UnitPoint[] {
  return outline.map(([along, across]) => [along + alongOffset, across])
}

export function addOutlineCap(structure: TriangleSoup, space: LocalSpace, outline: UnitPoint[], height: number, color: Color) {
  flatCap(
    structure,
    outline.map(([along, across]) => space.point(along, across)),
    height,
    color,
  )
}

export function addOutlineWalls(structure: TriangleSoup, space: LocalSpace, outline: UnitPoint[], bottom: number, top: number, color: Color) {
  loft(structure, space, { outline, height: bottom }, { outline, height: top }, color)
}

export function addFacingQuad(structure: TriangleSoup, corners: Vector3[], reference: Vector3, color: Color) {
  const facing = corners
    .reduce((sum, corner) => sum.add(corner), new Vector3())
    .multiplyScalar(1 / corners.length)
    .sub(reference)
  structure.addFacingTriangle(corners[0], corners[1], corners[2], facing, color)
  structure.addFacingTriangle(corners[0], corners[2], corners[3], facing, color)
}

function wheelRimPoint(space: LocalSpace, along: number, across: number, radius: number, halfWidth: number, side: number, segment: number): Vector3 {
  const radians = (segment * Math.PI * 2) / WHEEL_SEGMENTS
  return space.position(along + Math.cos(radians) * radius, across + side * halfWidth, radius + Math.sin(radians) * radius)
}

function addWheelTread(structure: TriangleSoup, space: LocalSpace, along: number, across: number, radius: number, halfWidth: number) {
  const axisCentre = space.position(along, across, radius)
  for (let segment = 0; segment < WHEEL_SEGMENTS; segment++) {
    const next = (segment + 1) % WHEEL_SEGMENTS
    addFacingQuad(
      structure,
      [
        wheelRimPoint(space, along, across, radius, halfWidth, -1, segment),
        wheelRimPoint(space, along, across, radius, halfWidth, -1, next),
        wheelRimPoint(space, along, across, radius, halfWidth, 1, next),
        wheelRimPoint(space, along, across, radius, halfWidth, 1, segment),
      ],
      axisCentre,
      TYRE_COLOR,
    )
  }
}

function addWheelFace(
  structure: TriangleSoup,
  space: LocalSpace,
  along: number,
  across: number,
  centreHeight: number,
  faceRadius: number,
  outwardSide: number,
  color: Color,
) {
  const centre = space.position(along, across, centreHeight)
  const outward = space.position(along, across + outwardSide, centreHeight).sub(centre)
  const rimPoint = (segment: number) => {
    const radians = (segment * Math.PI * 2) / WHEEL_SEGMENTS
    return space.position(along + Math.cos(radians) * faceRadius, across, centreHeight + Math.sin(radians) * faceRadius)
  }
  for (let segment = 0; segment < WHEEL_SEGMENTS; segment++) {
    structure.addFacingTriangle(centre, rimPoint(segment), rimPoint((segment + 1) % WHEEL_SEGMENTS), outward, color)
  }
}

export function addWheel(structure: TriangleSoup, space: LocalSpace, along: number, across: number, radius: number, width: number) {
  const halfWidth = width / 2
  const outwardSide = across < 0 ? -1 : 1
  addWheelTread(structure, space, along, across, radius, halfWidth)
  addWheelFace(structure, space, along, across + outwardSide * halfWidth, radius, radius, outwardSide, TYRE_COLOR)
  addWheelFace(structure, space, along, across + outwardSide * (halfWidth + HUBCAP_PROUD), radius, radius * HUBCAP_RADIUS_SCALE, outwardSide, HUBCAP_COLOR)
}

export function addWheelRows(structure: TriangleSoup, space: LocalSpace, alongPositions: number[], acrossPositions: number[], radius: number, width: number) {
  for (const along of alongPositions) {
    for (const across of acrossPositions) addWheel(structure, space, along, across, radius, width)
  }
}
