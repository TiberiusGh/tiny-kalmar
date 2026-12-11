import { asEntity } from './sceneEntities'
import { Color } from 'three'
import { buildingFootprints } from '../buildings/footprints'
import { addHouse } from '../buildings/houses'
import { FACADE_COLORS, HOUSE_ROOF_COLORS, PLINTH_DARKNESS, type BuildingStyle } from '../buildings/palette'
import { levelsToHeight } from '../projection'
import type { UnitPoint } from '../sphericalGeometry'
import type { PocketParts } from './pocketKit'

export type HousePalette = 'pastel' | 'falu' | 'ochre'

export interface HouseRowDefinition {
  start: UnitPoint
  headingDegrees: number
  widths: number[]
  depth: number
  levels: number[]
  palette: HousePalette
}

const FALU_FACADES = ['#a23a2a', '#b04632', '#933626']
const FALU_ROOFS = ['#3f4247', '#55504c', '#4a3f3b']
const FALU_PLINTH = '#f3ecdc'
const OCHRE_FACADES = ['#e3b45a', '#e9c682', '#d9a64a']
const OCHRE_ROOFS = ['#b5503c', '#a8452f', '#c0583f']
const PASTEL_STRIDE = 3

export function houseStyle(palette: HousePalette, houseIndex: number, levels: number): BuildingStyle {
  const seed = houseIndex * 37 + levels
  const wallHeight = levelsToHeight(levels)
  if (palette === 'falu') {
    return {
      facade: new Color(FALU_FACADES[houseIndex % FALU_FACADES.length]),
      plinth: new Color(FALU_PLINTH),
      roof: new Color(FALU_ROOFS[houseIndex % FALU_ROOFS.length]),
      wallHeight,
      seed,
      cladding: 'timber',
    }
  }
  if (palette === 'ochre') {
    const facade = new Color(OCHRE_FACADES[houseIndex % OCHRE_FACADES.length])
    return { facade, plinth: facade.clone().multiplyScalar(PLINTH_DARKNESS), roof: new Color(OCHRE_ROOFS[houseIndex % OCHRE_ROOFS.length]), wallHeight, seed }
  }
  const facade = new Color(FACADE_COLORS[(houseIndex * PASTEL_STRIDE + levels) % FACADE_COLORS.length])
  return {
    facade,
    plinth: facade.clone().multiplyScalar(PLINTH_DARKNESS),
    roof: new Color(HOUSE_ROOF_COLORS[(houseIndex + levels) % HOUSE_ROOF_COLORS.length]),
    wallHeight,
    seed,
  }
}

export function addHouseRow(parts: PocketParts, row: HouseRowDefinition) {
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
      addHouse(parts.structure, parts.details, outline, style, {
        hasChimney: index % 2 === 0,
        hasDoor: true,
        roofShape: 'gable',
        streetFacing,
        blankSideWalls: true,
      })
      parts.footprints.push(...buildingFootprints(outline))
    })
  })
}
