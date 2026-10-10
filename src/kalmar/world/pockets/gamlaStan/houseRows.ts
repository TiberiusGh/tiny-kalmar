import { addHouseRow, type HouseRowDefinition } from '../../houseRows'
import type { PocketParts } from '../../pocketKit'

const ROWS: HouseRowDefinition[] = [
  { start: [3.9, 5.2], headingDegrees: 0, widths: [2.1, 1.9, 2], depth: 2.4, levels: [3, 2, 3], palette: 'pastel' },
  { start: [5, -0.5], headingDegrees: 0, widths: [2, 2.1], depth: 1.7, levels: [2, 3], palette: 'ochre' },
  { start: [8.2, -2.4], headingDegrees: 270, widths: [2, 2], depth: 1.6, levels: [3, 2], palette: 'pastel' },
  { start: [-5.6, -2.6], headingDegrees: 180, widths: [1.8, 1.7], depth: 1.4, levels: [2, 3], palette: 'pastel' },
  { start: [2.4, -5.2], headingDegrees: 180, widths: [1.9, 1.9, 1.7], depth: 1.4, levels: [3, 2, 3], palette: 'pastel' },
  { start: [-6, 5.2], headingDegrees: 90, widths: [2, 2], depth: 1.6, levels: [2, 3], palette: 'ochre' },
]

export function addTownHouses(parts: PocketParts) {
  ROWS.forEach((row) => addHouseRow(parts, row))
}
