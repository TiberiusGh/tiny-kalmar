import { greyBoxPocket } from './greyBox'

export const slottet = greyBoxPocket({
  flatRadius: 12,
  landmarkHeight: 5,
  places: { 'Kalmar slott': [0, 0], Slottsön: [0, -4.5], Stadsparken: [0, -10] },
  waterBodies: [{ points: [[-4, -6], [-7, 0], [-4, 6], [0, 7.5], [4, 6], [7, 0], [4, -6]], radii: [1.4, 1.6, 1.6, 1.6, 1.6, 1.6, 1.4] }],
})
