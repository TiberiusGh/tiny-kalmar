import { asEntity } from '../sceneEntities'
import { Color } from 'three'
import { buildingFootprints } from '../../buildings/footprints'
import { addHouse } from '../../buildings/houses'
import type { BuildingStyle } from '../../buildings/palette'
import { levelsToHeight } from '../../projection'
import type { UnitPoint } from '../../sphericalGeometry'
import type { PocketParts } from '../pocketKit'

export type RealRowPalette = 'kalmarStucco' | 'larmtorgetWhite' | 'malmenTimber'

export interface RealHouseRow {
  start: UnitPoint
  headingDegrees: number
  widths: number[]
  depth: number
  levels: number[]
  palette: RealRowPalette
}

interface PaletteColors {
  facades: string[]
  roofs: string[]
  plinth: string
}

const PALETTES: Record<RealRowPalette, PaletteColors> = {
  kalmarStucco: {
    facades: ['#e7d7a4', '#d9b26a', '#d9a5a0', '#efe8d8', '#e6d9a8'],
    roofs: ['#b8573c', '#a8452f'],
    plinth: '#b7a999',
  },
  larmtorgetWhite: {
    facades: ['#f2f2ee', '#f2f2ee', '#d9b26a', '#f2f2ee'],
    roofs: ['#7fa593', '#7fa593', '#b8573c'],
    plinth: '#8c928d',
  },
  malmenTimber: {
    facades: ['#8e2f22', '#d3a94e', '#7a3b2c', '#c8c6bd', '#d3a94e'],
    roofs: ['#3e352e', '#6d6a5f'],
    plinth: '#f2f2ee',
  },
}

function houseStyle(palette: RealRowPalette, houseIndex: number, levels: number): BuildingStyle {
  const colors = PALETTES[palette]
  return {
    facade: new Color(colors.facades[houseIndex % colors.facades.length]),
    plinth: new Color(colors.plinth),
    roof: new Color(colors.roofs[houseIndex % colors.roofs.length]),
    wallHeight: levelsToHeight(levels),
    seed: houseIndex * 37 + levels,
    cladding: palette === 'malmenTimber' ? 'timber' : 'stucco',
  }
}

export function addRealHouseRow(parts: PocketParts, row: RealHouseRow) {
  asEntity('building', () => {
    const heading = (row.headingDegrees * Math.PI) / 180
    const alongAxis: UnitPoint = [Math.cos(heading), Math.sin(heading)]
    const inwardAxis: UnitPoint = [-alongAxis[1], alongAxis[0]]
    const streetFacing: UnitPoint = [-inwardAxis[0], -inwardAxis[1]]
    const pointAt = (distance: number, inward: number): UnitPoint => [
      row.start[0] + alongAxis[0] * distance + inwardAxis[0] * inward,
      row.start[1] + alongAxis[1] * distance + inwardAxis[1] * inward,
    ]
    let from = 0
    row.widths.forEach((width, index) => {
      const outline = [pointAt(from, 0), pointAt(from + width, 0), pointAt(from + width, row.depth), pointAt(from, row.depth)]
      from += width
      const style = houseStyle(row.palette, index, row.levels[index % row.levels.length])
      addHouse(parts.structure, parts.details, outline, style, { hasChimney: index % 2 === 0, hasDoor: true, roofShape: 'gable', streetFacing })
      parts.footprints.push(...buildingFootprints(outline))
    })
  })
}
