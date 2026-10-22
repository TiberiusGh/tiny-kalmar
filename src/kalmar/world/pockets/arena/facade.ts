import { Color } from 'three'
import { prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { frameAt } from '../../decor'
import type { PocketParts } from '../../pocketKit'
import { ovalPoint, TIERS } from './bowl'

const OUTER_OVAL = TIERS[0].outer
const ROOF_TOP = TIERS[0].top + 0.1
const SKIN_OFFSET = 1.004
const ENTRANCE_DEGREES = [50, 90, 130, 215, 325]
const LETTERING_DEGREES = [270, 90]
const FLOODLIGHT_DEGREES = Array.from({ length: 16 }, (_, step) => 28 + step * 20.5)

const COLORS = {
  gold: new Color('#d6a52e'),
  door: new Color('#ffd98a'),
  doorFrame: new Color('#3b4650'),
  canopy: new Color('#f4f4f0'),
  light: new Color('#fff2b8'),
  mullion: new Color('#cfd6d8'),
}

function tangentDegrees(degrees: number) {
  const radians = (degrees * Math.PI) / 180
  const east = -OUTER_OVAL.halfEast * Math.sin(radians)
  const north = OUTER_OVAL.halfNorth * Math.cos(radians)
  return (Math.atan2(north, east) * 180) / Math.PI
}

function pointOnSkin(degrees: number, scale: number): UnitPoint {
  const [east, north] = ovalPoint(OUTER_OVAL, degrees)
  return [east * scale, north * scale]
}

function addEntrance(parts: PocketParts, degrees: number) {
  const heading = tangentDegrees(degrees)
  prism(parts.details, frameAt(pointOnSkin(degrees, SKIN_OFFSET + 0.012), 0.34, 0.04, heading), 0, 0.62, COLORS.doorFrame, COLORS.doorFrame)
  prism(parts.details, frameAt(pointOnSkin(degrees, SKIN_OFFSET + 0.02), 0.26, 0.04, heading), 0, 0.55, COLORS.door, COLORS.door)
  prism(parts.details, frameAt(pointOnSkin(degrees, SKIN_OFFSET + 0.04), 0.5, 0.07, heading), 0.62, 0.7, COLORS.canopy, COLORS.canopy)
}

function addLettering(parts: PocketParts, degrees: number) {
  const heading = tangentDegrees(degrees)
  prism(parts.details, frameAt(pointOnSkin(degrees, SKIN_OFFSET), 1.3, 0.03, heading), 1.2, 1.5, COLORS.gold, COLORS.gold)
  const crestDegrees = degrees === 270 ? degrees + 15 : degrees - 15
  prism(parts.details, frameAt(pointOnSkin(crestDegrees, SKIN_OFFSET), 0.22, 0.04, tangentDegrees(crestDegrees)), 1.1, 1.6, COLORS.gold, COLORS.gold)
}

function addMullions(parts: PocketParts) {
  for (let degrees = 18; degrees < 342; degrees += 18) {
    prism(parts.details, frameAt(pointOnSkin(degrees, SKIN_OFFSET), 0.02, 0.025, tangentDegrees(degrees)), 0.4, 2.3, COLORS.mullion, COLORS.mullion)
  }
}

function addRoofFloodlight(parts: PocketParts, degrees: number) {
  prism(parts.structure, frameAt(pointOnSkin(degrees, 1), 0.22, 0.07, tangentDegrees(degrees)), ROOF_TOP, ROOF_TOP + 0.32, COLORS.light, COLORS.light)
}

export function addFacadeDetails(parts: PocketParts) {
  ENTRANCE_DEGREES.forEach((degrees) => addEntrance(parts, degrees))
  LETTERING_DEGREES.forEach((degrees) => addLettering(parts, degrees))
  addMullions(parts)
}

export function addRoofFloodlights(parts: PocketParts) {
  FLOODLIGHT_DEGREES.forEach((degrees) => addRoofFloodlight(parts, degrees))
}
