import type { Color } from 'three'
import { circleRing } from '../../../buildings/orientedFrame'
import { lathe, surfacePoint } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { localSpace } from '../../propShapes'

const BLOB_LATITUDES = [-Math.PI / 2, -Math.PI / 4, 0, Math.PI / 4, Math.PI / 2]

export function blob(
  soup: TriangleSoup,
  centre: UnitPoint,
  centreHeight: number,
  horizontalRadius: number,
  verticalRadius: number,
  color: Color,
  segmentCount = 8,
) {
  const profile = BLOB_LATITUDES.map((latitude) => ({
    radius: horizontalRadius * Math.cos(latitude),
    height: centreHeight + verticalRadius * Math.sin(latitude),
  }))
  lathe(soup, centre, profile, segmentCount, color)
}

export function offsetPoint(origin: UnitPoint, headingDegrees: number, along: number, across: number): UnitPoint {
  return localSpace(origin, headingDegrees).point(along, across)
}

export function stripedCone(
  soup: TriangleSoup,
  centre: UnitPoint,
  radius: number,
  baseHeight: number,
  apexHeight: number,
  colors: Color[],
  segmentCount: number,
) {
  const rim = circleRing(centre, radius, segmentCount, 0).map((point) => surfacePoint(point, baseHeight))
  const apex = surfacePoint(centre, apexHeight)
  rim.forEach((corner, segment) => soup.addOutwardTriangle(corner, rim[(segment + 1) % segmentCount], apex, colors[segment % colors.length]))
}

export function stripedSkirt(
  soup: TriangleSoup,
  centre: UnitPoint,
  radius: number,
  bottomHeight: number,
  topHeight: number,
  colors: Color[],
  segmentCount: number,
) {
  const ringAt = (height: number) => circleRing(centre, radius, segmentCount, 0).map((point) => surfacePoint(point, height))
  const [bottom, top] = [ringAt(bottomHeight), ringAt(topHeight)]
  const axis = surfacePoint(centre, bottomHeight)
  bottom.forEach((corner, segment) => {
    const next = (segment + 1) % segmentCount
    const outward = corner.clone().sub(axis)
    const color = colors[segment % colors.length]
    soup.addFacingTriangle(corner, bottom[next], top[next], outward, color)
    soup.addFacingTriangle(corner, top[next], top[segment], outward, color)
  })
}
