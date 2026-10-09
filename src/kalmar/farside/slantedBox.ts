import type { Color } from 'three'
import { surfacePoint, type HeightAt } from '../buildings/primitives'
import type { TriangleSoup } from '../buildings/triangleSoup'
import type { UnitPoint } from '../sphericalGeometry'

export interface SlantedBox {
  start: UnitPoint
  end: UnitPoint
  halfWidth: number
  bottomHeightAt: HeightAt
  topHeightAt: HeightAt
  sideColor: Color
  topColor: Color
  hasEndCaps?: boolean
}

function acrossAxis(start: UnitPoint, end: UnitPoint): UnitPoint {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1]) || 1
  return [-(end[1] - start[1]) / length, (end[0] - start[0]) / length]
}

function lateral(point: UnitPoint, across: UnitPoint, offset: number): UnitPoint {
  return [point[0] + across[0] * offset, point[1] + across[1] * offset]
}

export function addSlantedBox(soup: TriangleSoup, box: SlantedBox) {
  const { start, end, halfWidth } = box
  const across = acrossAxis(start, end)
  const corner = (point: UnitPoint, side: number, heightAt: HeightAt) => surfacePoint(lateral(point, across, side * halfWidth), heightAt(point))
  const [bottomLeftStart, bottomLeftEnd] = [corner(start, 1, box.bottomHeightAt), corner(end, 1, box.bottomHeightAt)]
  const [bottomRightStart, bottomRightEnd] = [corner(start, -1, box.bottomHeightAt), corner(end, -1, box.bottomHeightAt)]
  const [topLeftStart, topLeftEnd] = [corner(start, 1, box.topHeightAt), corner(end, 1, box.topHeightAt)]
  const [topRightStart, topRightEnd] = [corner(start, -1, box.topHeightAt), corner(end, -1, box.topHeightAt)]
  const outwardLeft = surfacePoint(lateral(start, across, halfWidth + 1), 0).sub(surfacePoint(start, 0))
  const outwardRight = outwardLeft.clone().negate()
  const forward = surfacePoint(end, 0).sub(surfacePoint(start, 0))

  soup.addOutwardTriangle(topRightStart, topRightEnd, topLeftEnd, box.topColor)
  soup.addOutwardTriangle(topRightStart, topLeftEnd, topLeftStart, box.topColor)
  soup.addFacingTriangle(bottomLeftStart, bottomLeftEnd, topLeftEnd, outwardLeft, box.sideColor)
  soup.addFacingTriangle(bottomLeftStart, topLeftEnd, topLeftStart, outwardLeft, box.sideColor)
  soup.addFacingTriangle(bottomRightStart, bottomRightEnd, topRightEnd, outwardRight, box.sideColor)
  soup.addFacingTriangle(bottomRightStart, topRightEnd, topRightStart, outwardRight, box.sideColor)
  soup.addInwardTriangle(bottomRightStart, bottomRightEnd, bottomLeftEnd, box.sideColor)
  soup.addInwardTriangle(bottomRightStart, bottomLeftEnd, bottomLeftStart, box.sideColor)
  if (!box.hasEndCaps) return
  soup.addFacingTriangle(bottomRightStart, bottomLeftStart, topLeftStart, forward.clone().negate(), box.sideColor)
  soup.addFacingTriangle(bottomRightStart, topLeftStart, topRightStart, forward.clone().negate(), box.sideColor)
  soup.addFacingTriangle(bottomRightEnd, bottomLeftEnd, topLeftEnd, forward, box.sideColor)
  soup.addFacingTriangle(bottomRightEnd, topLeftEnd, topRightEnd, forward, box.sideColor)
}
