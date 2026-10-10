import { Color } from 'three'
import { addDiscPad, addMeadowGrass, addTrees, frameAt, PLAZA_LIFT } from '../decor'
import { addBoat, addFlagPole, addSignpost } from '../furniture'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addDeck, addParapets, addPiers } from './olandsBridge/deck'
import { addGates, addLamps } from './olandsBridge/gates'

const GRAVEL_COLOR = new Color('#ecdcb4')
const SAILBOAT_COLOR = new Color('#f4f1e8')

function build(parts: PocketParts) {
  addDeck(parts.structure)
  addParapets(parts.structure)
  addPiers(parts.structure)
  addGates(parts.structure)
  addLamps(parts.structure)
  addDiscPad(parts.details, [0, 6.7], 1.7, PLAZA_LIFT, GRAVEL_COLOR)
  addSignpost(parts.structure, [1.8, 6.4], 20)
  addFlagPole(parts.structure, [-1.8, 6.4])
  addBoat(parts.structure, [2.6, 0.6], 80, 1.6, SAILBOAT_COLOR)
  addTrees(parts, [[-3.4, 6.3], [3.8, 6.6]], 4200)
  addMeadowGrass(parts, frameAt([0, 6.4], 4, 1), 40, 4301)
}

export const olandsBridge: PocketKit = { build, flatRadius: 7, waterBodies: [], places: {} }
