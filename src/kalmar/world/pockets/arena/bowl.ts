import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { constantHeight, flatCap, wallBand } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'

const GATE_HALF_ANGLE = 18
const SECTOR_ANGLE = 9
const GROUND_SINK = -0.1
const GLAZING_TOP = 0.4
const SKIN_TOP = 2.3
const ROOF_OVERHANG = 1.02

const COLORS = {
  glow: new Color('#ff4d55'),
  glowLight: new Color('#ff7a80'),
  glazing: new Color('#7b8a96'),
  roofEdge: new Color('#f4f4f0'),
  truss: new Color('#8f98a2'),
  seatRed: new Color('#d0212b'),
  seatWhite: new Color('#f6f6fa'),
}

export interface OvalSize {
  halfEast: number
  halfNorth: number
}

export interface Tier {
  outer: OvalSize
  inner: OvalSize
  top: number
}

export const TIERS: Tier[] = [
  { outer: { halfEast: 6.6, halfNorth: 5.2 }, inner: { halfEast: 5.7, halfNorth: 4.4 }, top: 2.6 },
  { outer: { halfEast: 5.7, halfNorth: 4.4 }, inner: { halfEast: 4.8, halfNorth: 3.6 }, top: 1.9 },
  { outer: { halfEast: 4.8, halfNorth: 3.6 }, inner: { halfEast: 4, halfNorth: 2.9 }, top: 1.25 },
  { outer: { halfEast: 4, halfNorth: 2.9 }, inner: { halfEast: 3.4, halfNorth: 2.3 }, top: 0.6 },
]

export function ovalPoint(size: OvalSize, degrees: number): UnitPoint {
  const radians = (degrees * Math.PI) / 180
  return [Math.cos(radians) * size.halfEast, Math.sin(radians) * size.halfNorth]
}

function sectorRing(tier: Tier, fromDegrees: number) {
  const toDegrees = fromDegrees + SECTOR_ANGLE
  return [ovalPoint(tier.outer, fromDegrees), ovalPoint(tier.outer, toDegrees), ovalPoint(tier.inner, toDegrees), ovalPoint(tier.inner, fromDegrees)]
}

function addSector(parts: PocketParts, ring: UnitPoint[], bottom: number, top: number, wallColor: Color, capColor: Color) {
  wallBand(parts.structure, ring, constantHeight(bottom), constantHeight(top), wallColor)
  flatCap(parts.structure, ring, top, capColor)
}

function scaledRing(ring: UnitPoint[], scale: number): UnitPoint[] {
  return ring.map(([east, north]) => [east * scale, north * scale])
}

function addGlowingShell(parts: PocketParts, ring: UnitPoint[], top: number, sector: number) {
  const skinColor = sector % 2 === 0 ? COLORS.glow : COLORS.glowLight
  addSector(parts, ring, GROUND_SINK, GLAZING_TOP, COLORS.glazing, COLORS.glazing)
  addSector(parts, ring, GLAZING_TOP, SKIN_TOP, skinColor, skinColor)
  addSector(parts, ring, SKIN_TOP, top, COLORS.truss, COLORS.truss)
  addSector(parts, scaledRing(ring, ROOF_OVERHANG), top, top + 0.1, COLORS.roofEdge, COLORS.roofEdge)
}

function addSeatSector(parts: PocketParts, ring: UnitPoint[], top: number, isRed: boolean) {
  const color = isRed ? COLORS.seatRed : COLORS.seatWhite
  addSector(parts, ring, GROUND_SINK, top, color, color)
}

export function addBowl(parts: PocketParts) {
  asEntity('building', () => {
    const sectorCount = (360 - GATE_HALF_ANGLE * 2) / SECTOR_ANGLE
    TIERS.forEach((tier, tierIndex) => {
      for (let sector = 0; sector < sectorCount; sector++) {
        const ring = sectorRing(tier, GATE_HALF_ANGLE + sector * SECTOR_ANGLE)
        if (tierIndex === 0) addGlowingShell(parts, ring, tier.top, sector)
        else addSeatSector(parts, ring, tier.top, (sector + tierIndex) % 2 === 0)
      }
    })
  })
}
