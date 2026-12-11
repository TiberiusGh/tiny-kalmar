import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import { addSlantedBox } from '../../slantedBox'
import type { PocketParts } from '../../pocketKit'

export const HUB_HEIGHT = 1.75
export const WHEEL_RADIUS = 1.4
const SPOKE_ANGLES_DEGREES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]
const SIDE_OFFSET = 0.22
const SPOKE_HALF_THICKNESS = 0.035
const LEG_SPREAD = 1.0
const LEG_OFFSET = 0.4
const GONDOLA_COLORS = ['#d9544c', '#f5c542', '#4fa7d9', '#f06a8b', '#7bbf5a', '#ff9d4d']
export const GONDOLA_ANGLES_DEGREES = [0, 60, 120, 180, 240, 300]

const RIM_COLOR = new Color('#f4f1e8')
const SPOKE_COLOR = new Color('#e8e3d4')
const LEG_COLOR = new Color('#c8453d')

interface WheelPoint {
  point: UnitPoint
  height: number
}

function rimPoint(hub: UnitPoint, angleDegrees: number): WheelPoint {
  const angle = (angleDegrees * Math.PI) / 180
  return { point: [hub[0], hub[1] + Math.cos(angle) * WHEEL_RADIUS], height: HUB_HEIGHT + Math.sin(angle) * WHEEL_RADIUS }
}

function addBeam(soup: TriangleSoup, east: number, from: WheelPoint, to: WheelPoint, halfWidth: number, color: Color) {
  const northSpan = to.point[1] - from.point[1]
  const heightAt =
    (offset: number) =>
    ([, north]: UnitPoint) =>
      from.height + ((north - from.point[1]) / northSpan) * (to.height - from.height) + offset
  addSlantedBox(soup, {
    start: [east, from.point[1]],
    end: [east, to.point[1]],
    halfWidth,
    bottomHeightAt: heightAt(-SPOKE_HALF_THICKNESS),
    topHeightAt: heightAt(SPOKE_HALF_THICKNESS),
    sideColor: color,
    topColor: color,
    hasEndCaps: true,
  })
}

function addVerticalSpoke(soup: TriangleSoup, east: number, hub: UnitPoint, angleDegrees: number) {
  const tip = rimPoint(hub, angleDegrees)
  const [bottom, top] = tip.height < HUB_HEIGHT ? [tip.height, HUB_HEIGHT] : [HUB_HEIGHT, tip.height]
  prism(soup, frameAt([east, hub[1]], SPOKE_HALF_THICKNESS, SPOKE_HALF_THICKNESS), bottom, top, SPOKE_COLOR, SPOKE_COLOR)
}

function addSide(soup: TriangleSoup, east: number, hub: UnitPoint) {
  const hubPoint: WheelPoint = { point: hub, height: HUB_HEIGHT }
  SPOKE_ANGLES_DEGREES.forEach((angle, index) => {
    const tip = rimPoint(hub, angle)
    const next = rimPoint(hub, SPOKE_ANGLES_DEGREES[(index + 1) % SPOKE_ANGLES_DEGREES.length])
    if (angle % 180 === 90) addVerticalSpoke(soup, east, hub, angle)
    else addBeam(soup, east, hubPoint, tip, SPOKE_HALF_THICKNESS, SPOKE_COLOR)
    if (Math.abs(tip.point[1] - next.point[1]) > 1e-6) addBeam(soup, east, tip, next, SPOKE_HALF_THICKNESS * 1.3, RIM_COLOR)
  })
}

function addLegs(soup: TriangleSoup, hub: UnitPoint) {
  const hubPoint: WheelPoint = { point: hub, height: HUB_HEIGHT }
  for (const side of [-1, 1]) {
    for (const direction of [-1, 1]) {
      const foot: WheelPoint = { point: [hub[0] + side * LEG_OFFSET, hub[1] + direction * LEG_SPREAD], height: 0 }
      addBeam(soup, hub[0] + side * LEG_OFFSET, foot, hubPoint, 0.06, LEG_COLOR)
    }
  }
}

export function addWheelRotor(soup: TriangleSoup, hub: UnitPoint) {
  for (const side of [-1, 1]) addSide(soup, hub[0] + side * SIDE_OFFSET, hub)
}

export function gondolaColor(index: number) {
  return new Color(GONDOLA_COLORS[index % GONDOLA_COLORS.length])
}

export function addGondola(soup: TriangleSoup, hub: UnitPoint, angleDegrees: number, color: Color) {
  const rim = rimPoint(hub, angleDegrees)
  prism(soup, frameAt([hub[0], rim.point[1]], SIDE_OFFSET - 0.03, 0.1), rim.height - 0.3, rim.height + 0.02, color, color)
}

export function gondolaPivot(hub: UnitPoint, angleDegrees: number): WheelPoint {
  return rimPoint(hub, angleDegrees)
}

export function addFerrisWheel(parts: PocketParts, hub: UnitPoint) {
  asEntity('ferrisWheel', () => {
    addLegs(parts.structure, hub)
    prism(parts.structure, frameAt(hub, LEG_OFFSET + 0.06, 0.08), HUB_HEIGHT - 0.08, HUB_HEIGHT + 0.08, LEG_COLOR, LEG_COLOR)
  })
}
