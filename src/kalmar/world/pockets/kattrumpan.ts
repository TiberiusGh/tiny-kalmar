import { greyBoxPocket } from './greyBox'

export const kattrumpan = greyBoxPocket({
  flatRadius: 9,
  landmarkHeight: 3,
  places: { Kajen: [2.5, 0], Tullhuset: [-4, 3] },
  waterBodies: [{ points: [[0, -11], [0, -2]], radii: [3.5, 2.5] }],
})
