import { Color } from 'three'
import { pick, stableRandom } from '../meshParts'
import { levelsToHeight } from '../projection'
import type { KalmarBuilding } from '../worldData'

export type Cladding = 'stucco' | 'timber'

export interface BuildingStyle {
  facade: Color
  plinth: Color
  roof: Color
  wallHeight: number
  seed: number
  cladding?: Cladding
}

export const FACADE_COLORS = ['#efc96f', '#e8a08a', '#f4e8c8', '#bfd8b0', '#a9c0d0', '#f6f3ea', '#e5b0b5', '#e6c08a']
export const HOUSE_ROOF_COLORS = ['#b5503c', '#a8452f', '#c0583f', '#b5503c', '#5f6670', '#7a4e44']
const CIVIC_ROOF_COLORS = ['#6e9a86']
export const PLINTH_DARKNESS = 0.72
const LEVEL_OFFSETS = [-1, 0, 0, 1]
const MAXIMUM_LEVELS = 6

function differentIndex(index: number, itemCount: number, seed: number) {
  return (index + 1 + Math.floor(stableRandom(seed) * (itemCount - 1))) % itemCount
}

function styledLevels(building: KalmarBuilding, previousLevels: number | null) {
  const levels = Math.min(MAXIMUM_LEVELS, Math.max(1, building.levels + pick(LEVEL_OFFSETS, building.id + 3)))
  if (building.kind === 'civic' || levels !== previousLevels) return levels
  if (levels > 2) return levels - 1
  return levels + 1
}

interface BlockedBuilding extends KalmarBuilding {
  block?: string
}

export function buildingStyles(buildings: BlockedBuilding[]): BuildingStyle[] {
  let previousBlock: string | undefined
  let previousFacadeIndex = -1
  let previousRoofIndex = -1
  let previousLevels: number | null = null
  return buildings.map((building) => {
    const sharesBlock = building.block !== undefined && building.block === previousBlock
    let facadeIndex = Math.floor(stableRandom(building.id) * FACADE_COLORS.length)
    if (sharesBlock && facadeIndex === previousFacadeIndex) facadeIndex = differentIndex(facadeIndex, FACADE_COLORS.length, building.id + 1)
    const roofColors = building.kind === 'civic' ? CIVIC_ROOF_COLORS : HOUSE_ROOF_COLORS
    let roofIndex = Math.floor(stableRandom(building.id + 7) * roofColors.length)
    if (sharesBlock && roofIndex === previousRoofIndex) roofIndex = differentIndex(roofIndex, roofColors.length, building.id + 2)
    const levels = styledLevels(building, sharesBlock ? previousLevels : null)
    previousBlock = building.block
    previousFacadeIndex = facadeIndex
    previousRoofIndex = roofIndex
    previousLevels = levels
    const facade = new Color(FACADE_COLORS[facadeIndex])
    return {
      facade,
      plinth: facade.clone().multiplyScalar(PLINTH_DARKNESS),
      roof: new Color(roofColors[roofIndex]),
      wallHeight: levelsToHeight(levels),
      seed: building.id,
    }
  })
}

const CREAM_TRIM = new Color('#f3ecdc')
const WHITE = new Color('#ffffff')
const DARK_WALL_LIGHTNESS = 0.3
const LIGHT_WALL_LIGHTNESS = 0.7
const LIGHT_WALL_TRIM_DARKNESS = 0.75
const MID_WALL_TRIM_LIGHTENING = 0.4

const TIMBER_TRIM = new Color('#f4f1e8')
const PALE_TIMBER_TRIM = new Color('#6f8f86')
const PALE_TIMBER_LIGHTNESS = 0.82

export function isTimber(style: BuildingStyle) {
  return style.cladding === 'timber'
}

function timberTrimColor(facade: Color) {
  const { l: lightness } = facade.getHSL({ h: 0, s: 0, l: 0 })
  if (lightness > PALE_TIMBER_LIGHTNESS) return PALE_TIMBER_TRIM.clone()
  return TIMBER_TRIM.clone()
}

export function houseTrimColor(style: BuildingStyle) {
  if (isTimber(style)) return timberTrimColor(style.facade)
  return trimColorFor(style.facade)
}

export function trimColorFor(facade: Color) {
  const { l: lightness } = facade.getHSL({ h: 0, s: 0, l: 0 })
  if (lightness < DARK_WALL_LIGHTNESS) return CREAM_TRIM.clone()
  if (lightness > LIGHT_WALL_LIGHTNESS) return facade.clone().multiplyScalar(LIGHT_WALL_TRIM_DARKNESS)
  return facade.clone().lerp(WHITE, MID_WALL_TRIM_LIGHTENING)
}
