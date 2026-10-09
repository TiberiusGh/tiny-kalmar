import { Color, ShapeUtils, Vector2, type Vector3 } from 'three'
import { LAND_TOP_RADIUS } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import { surfaceDirection } from '../surfaceMapping'
import { circleRing, outsetRing, pointFromFrame, rectangleRing, reversedRing, ringCentroid, type OrientedFrame } from './orientedFrame'
import type { TriangleSoup } from './triangleSoup'

export type HeightAt = (point: UnitPoint) => number

export interface LatheStep {
  radius: number
  height: number
}

export function constantHeight(height: number): HeightAt {
  return () => height
}

export function surfacePoint(point: UnitPoint, height: number) {
  return surfaceDirection(point).multiplyScalar(LAND_TOP_RADIUS + height)
}

export function wallBand(soup: TriangleSoup, ring: UnitPoint[], bottomHeightAt: HeightAt, topHeightAt: HeightAt, color: Color) {
  ring.forEach((start, index) => {
    const end = ring[(index + 1) % ring.length]
    soup.addQuad(
      surfacePoint(start, bottomHeightAt(start)),
      surfacePoint(end, bottomHeightAt(end)),
      surfacePoint(end, topHeightAt(end)),
      surfacePoint(start, topHeightAt(start)),
      color,
    )
  })
}

export function flatCap(soup: TriangleSoup, ring: UnitPoint[], height: number, color: Color, facesDown = false) {
  const contour = ring.map(([east, north]) => new Vector2(east, north))
  const corners: Vector3[] = ring.map((point) => surfacePoint(point, height))
  for (const [a, b, c] of ShapeUtils.triangulateShape(contour, [])) {
    if (facesDown) soup.addInwardTriangle(corners[a], corners[b], corners[c], color)
    else soup.addOutwardTriangle(corners[a], corners[b], corners[c], color)
  }
}

export function prism(soup: TriangleSoup, frame: OrientedFrame, bottom: number, top: number, wallColor: Color, capColor: Color, withUnderside = false) {
  const ring = rectangleRing(frame)
  wallBand(soup, ring, constantHeight(bottom), constantHeight(top), wallColor)
  flatCap(soup, ring, top, capColor)
  if (withUnderside) flatCap(soup, ring, bottom, wallColor, true)
}

export function parapetedRoof(soup: TriangleSoup, ring: UnitPoint[], wallHeight: number, parapetHeight: number, wallColor: Color, roofColor: Color) {
  wallBand(soup, ring, constantHeight(wallHeight), constantHeight(wallHeight + parapetHeight), wallColor)
  wallBand(soup, reversedRing(ring), constantHeight(wallHeight), constantHeight(wallHeight + parapetHeight), wallColor)
  flatCap(soup, ring, wallHeight, roofColor)
}

export function pyramidRoof(soup: TriangleSoup, ring: UnitPoint[], eaveHeight: number, rise: number, overhang: number, color: Color) {
  const apex = ringCentroid(ring)
  const apexPoint = surfacePoint(apex, eaveHeight + rise)
  const eaveRing = outsetRing(ring, overhang)
  const eavePoints = eaveRing.map((eavePoint, index) => {
    const distanceRatio = Math.hypot(eavePoint[0] - apex[0], eavePoint[1] - apex[1]) / Math.hypot(ring[index][0] - apex[0], ring[index][1] - apex[1])
    return surfacePoint(eavePoint, eaveHeight + rise * (1 - distanceRatio))
  })
  eavePoints.forEach((eavePoint, index) => {
    soup.addOutwardTriangle(eavePoint, eavePoints[(index + 1) % eavePoints.length], apexPoint, color)
  })
}

export function hippedRoof(soup: TriangleSoup, frame: OrientedFrame, eaveHeight: number, rise: number, overhang: number, color: Color) {
  const slope = rise / frame.halfWidth
  const eaveDrop = overhang * slope
  const length = frame.halfLength + overhang
  const width = frame.halfWidth + overhang
  const ridgeHalfLength = Math.max(0, frame.halfLength - frame.halfWidth)
  const corner = (along: number, across: number) => surfacePoint(pointFromFrame(frame, along, across), eaveHeight - eaveDrop)
  const ridge = (along: number) => surfacePoint(pointFromFrame(frame, along, 0), eaveHeight + rise)
  const [southWest, southEast, northEast, northWest] = [corner(-length, -width), corner(length, -width), corner(length, width), corner(-length, width)]
  const [ridgeWest, ridgeEast] = [ridge(-ridgeHalfLength), ridge(ridgeHalfLength)]
  soup.addOutwardTriangle(southWest, southEast, ridgeEast, color)
  soup.addOutwardTriangle(southWest, ridgeEast, ridgeWest, color)
  soup.addOutwardTriangle(southEast, northEast, ridgeEast, color)
  soup.addOutwardTriangle(northEast, northWest, ridgeWest, color)
  soup.addOutwardTriangle(northEast, ridgeWest, ridgeEast, color)
  soup.addOutwardTriangle(northWest, southWest, ridgeWest, color)
}

export function lathe(soup: TriangleSoup, centre: UnitPoint, profile: LatheStep[], segmentCount: number, color: Color, startAngle = 0) {
  const ringAt = (step: LatheStep) => circleRing(centre, step.radius, segmentCount, startAngle).map((point) => surfacePoint(point, step.height))
  for (let level = 0; level < profile.length - 1; level++) {
    const lower = ringAt(profile[level])
    const upper = ringAt(profile[level + 1])
    for (let segment = 0; segment < segmentCount; segment++) {
      const next = (segment + 1) % segmentCount
      soup.addQuad(lower[segment], lower[next], upper[next], upper[segment], color)
    }
  }
}
