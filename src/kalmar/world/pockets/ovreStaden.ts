import { greyBoxPocket } from './greyBox'

export const ovreStaden = greyBoxPocket({
  flatRadius: 9,
  landmarkHeight: 4,
  places: { Larmtorget: [0, 0], Unionsmonumentet: [-4, -3], 'Gamla vattentornet': [4, 4] },
})
