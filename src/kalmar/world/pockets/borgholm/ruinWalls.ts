import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { lathe, prism, surfacePoint } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'

export interface WallBay {
  width: number
  top: number
  hasWindow?: boolean
}

const WALL_THICKNESS = 0.46
const WINDOW_ROWS: [number, number][] = [
  [0.4, 0.8],
  [1.05, 1.4],
]
const STONE_COLORS = [new Color('#ad9e83'), new Color('#a1937a'), new Color('#b6a88d')]
const PLINTH_COLOR = new Color('#958870')
const COURSE_COLOR = new Color('#c1b397')
const PLINTH_HEIGHT = 0.3
const PLINTH_OUTSET = 0.07
const COURSE_BOTTOM = 0.86
const COURSE_HEIGHT = 0.07
const COURSE_OUTSET = 0.035

function headingDegrees(start: UnitPoint, end: UnitPoint) {
  return (Math.atan2(end[1] - start[1], end[0] - start[0]) * 180) / Math.PI
}

function addWallPiece(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, bottom: number, top: number, color: Color, outset = 0) {
  const centre: UnitPoint = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
  const halfLength = Math.hypot(end[0] - start[0], end[1] - start[1]) / 2
  prism(soup, frameAt(centre, halfLength, WALL_THICKNESS / 2 + outset, headingDegrees(start, end)), bottom, top, color, color)
}

function addCourses(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, floor: number, bay: WallBay) {
  addWallPiece(soup, start, end, floor - 0.05, floor + Math.min(PLINTH_HEIGHT, bay.top), PLINTH_COLOR, PLINTH_OUTSET)
  if (bay.top < COURSE_BOTTOM + COURSE_HEIGHT) return
  addWallPiece(soup, start, end, floor + COURSE_BOTTOM, floor + COURSE_BOTTOM + COURSE_HEIGHT, COURSE_COLOR, COURSE_OUTSET)
}

function pointAlong(start: UnitPoint, end: UnitPoint, distance: number): UnitPoint {
  const length = Math.hypot(end[0] - start[0], end[1] - start[1])
  return [start[0] + ((end[0] - start[0]) * distance) / length, start[1] + ((end[1] - start[1]) * distance) / length]
}

function addBay(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, floor: number, bay: WallBay, color: Color) {
  if (bay.top <= 0) return
  addCourses(soup, start, end, floor, bay)
  if (!bay.hasWindow) return addWallPiece(soup, start, end, floor - 0.05, floor + bay.top, color)
  let solidFrom = floor - 0.05
  for (const [windowBottom, windowTop] of WINDOW_ROWS) {
    addWallPiece(soup, start, end, solidFrom, floor + windowBottom, color)
    solidFrom = floor + windowTop
  }
  if (bay.top > solidFrom - floor) addWallPiece(soup, start, end, solidFrom, floor + bay.top, color)
}

export function addRuinWall(soup: TriangleSoup, start: UnitPoint, end: UnitPoint, floor: number, bays: WallBay[]) {
  asEntity('wall', () => {
    let travelled = 0
    bays.forEach((bay, index) => {
      const bayStart = pointAlong(start, end, travelled)
      travelled += bay.width
      addBay(soup, bayStart, pointAlong(start, end, travelled), floor, bay, STONE_COLORS[index % STONE_COLORS.length])
    })
  })
}

export function addTowerStub(soup: TriangleSoup, centre: UnitPoint, floor: number, outerRadius: number, topHeights: number[]) {
  asEntity('wall', () => {
    const stone = STONE_COLORS[0]
    const rim = STONE_COLORS[2]
    const innerRadius = outerRadius - WALL_THICKNESS
    const count = topHeights.length
    lathe(
      soup,
      centre,
      [
        { radius: outerRadius + PLINTH_OUTSET * 1.5, height: floor - 0.05 },
        { radius: outerRadius + PLINTH_OUTSET, height: floor + PLINTH_HEIGHT + 0.1 },
        { radius: outerRadius, height: floor + PLINTH_HEIGHT + 0.1 },
      ],
      count * 2,
      PLINTH_COLOR,
    )
    const ringPoint = (radius: number, index: number, height: number) => {
      const angle = (index / count) * Math.PI * 2
      return surfacePoint([centre[0] + Math.cos(angle) * radius, centre[1] + Math.sin(angle) * radius], height)
    }
    topHeights.forEach((topHeight, index) => {
      const next = index + 1
      const top = floor + topHeight
      const bottom = floor - 0.05
      soup.addQuad(
        ringPoint(outerRadius, index, bottom),
        ringPoint(outerRadius, next, bottom),
        ringPoint(outerRadius, next, top),
        ringPoint(outerRadius, index, top),
        stone,
      )
      soup.addQuad(
        ringPoint(innerRadius, next, bottom),
        ringPoint(innerRadius, index, bottom),
        ringPoint(innerRadius, index, top),
        ringPoint(innerRadius, next, top),
        stone,
      )
      soup.addQuad(
        ringPoint(innerRadius, index, top),
        ringPoint(innerRadius, next, top),
        ringPoint(outerRadius, next, top),
        ringPoint(outerRadius, index, top),
        rim,
      )
    })
  })
}
