import { addHouseRow, type HouseRowDefinition } from '../../houseRows'
import type { PocketParts } from '../../pocketKit'

const ROWS: HouseRowDefinition[] = [
  { start: [4.4, 6.4], headingDegrees: 0, widths: [2, 2, 1.8], depth: 1.5, levels: [3, 2, 3], palette: 'ochre' },
  { start: [-9.8, 6.3], headingDegrees: 0, widths: [2.1, 2, 2], depth: 1.6, levels: [2, 3, 2], palette: 'pastel' },
  { start: [9.2, 4.8], headingDegrees: 270, widths: [2.2, 2.2], depth: 1.4, levels: [2, 3], palette: 'pastel' },
  { start: [10, -7.6], headingDegrees: 90, widths: [2.2, 2.2], depth: 1.3, levels: [2, 2], palette: 'ochre' },
  { start: [8.4, -7.9], headingDegrees: 180, widths: [2.2, 2], depth: 1.3, levels: [2, 3], palette: 'pastel' },
  { start: [0.8, -6.6], headingDegrees: 180, widths: [2, 2], depth: 1.4, levels: [3, 2], palette: 'pastel' },
  { start: [-8.8, -1.2], headingDegrees: 0, widths: [2, 2], depth: 1.5, levels: [2, 3], palette: 'ochre' },
]

export function addTownHouses(parts: PocketParts) {
  ROWS.forEach((row) => addHouseRow(parts, row))
}
