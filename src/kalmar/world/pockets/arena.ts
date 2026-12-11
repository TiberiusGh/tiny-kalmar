import { asEntity } from '../sceneEntities'
import { Color } from 'three'
import { lathe, prism } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { addPad, frameAt, LAWN_LIFT, SAND_LIFT } from '../decor'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addBowl } from './arena/bowl'
import { addFacadeDetails, addRoofFloodlights } from './arena/facade'
import { addArenaSurroundings, ARENA_WALK_ROUTES } from './arena/surroundings'

const PITCH_HALF_LENGTH = 2.5
const PITCH_HALF_WIDTH = 1.4
const GOAL_HALF_WIDTH = 0.35
const GOAL_HEIGHT = 0.4
const FLOODLIGHT_HEIGHT = 4.4
const FLOODLIGHT_SPOTS: UnitPoint[] = [
  [-6, -6],
  [6, -6],
  [6, 6],
  [-6, 6],
]
const STRIPE_CENTRES = [-2, -1, 0, 1, 2]

const COLORS = {
  pitch: new Color('#6fcf6a'),
  pitchStripe: new Color('#63c25f'),
  line: new Color('#fbfbf4'),
  surround: new Color('#7fc46f'),
  mast: new Color('#8f98a2'),
  lamp: new Color('#fff2b8'),
}

function addPitch(parts: PocketParts) {
  addPad(parts.details, frameAt([0, 0], PITCH_HALF_LENGTH + 0.4, PITCH_HALF_WIDTH + 0.3), LAWN_LIFT, COLORS.surround)
  addPad(parts.details, frameAt([0, 0], PITCH_HALF_LENGTH, PITCH_HALF_WIDTH), SAND_LIFT, COLORS.pitch)
  for (const stripe of STRIPE_CENTRES) addPad(parts.details, frameAt([stripe, 0], 0.25, PITCH_HALF_WIDTH), SAND_LIFT + 0.004, COLORS.pitchStripe)
  const lineLift = SAND_LIFT + 0.008
  addPad(parts.details, frameAt([0, 0], 0.03, PITCH_HALF_WIDTH), lineLift, COLORS.line)
  for (const side of [-1, 1]) {
    addPad(parts.details, frameAt([0, side * PITCH_HALF_WIDTH], PITCH_HALF_LENGTH, 0.03), lineLift, COLORS.line)
    addPad(parts.details, frameAt([side * PITCH_HALF_LENGTH, 0], 0.03, PITCH_HALF_WIDTH), lineLift, COLORS.line)
    addPad(parts.details, frameAt([side * (PITCH_HALF_LENGTH - 0.5), 0], 0.03, 0.7), lineLift, COLORS.line)
  }
  addPad(parts.details, frameAt([0, 0], 0.4, 0.4), lineLift, COLORS.line)
  addPad(parts.details, frameAt([0, 0], 0.34, 0.34), lineLift + 0.002, COLORS.pitchStripe)
}

function addGoals(parts: PocketParts) {
  for (const side of [-1, 1]) {
    const along = side * (PITCH_HALF_LENGTH - 0.1)
    asEntity('goal', () => {
      for (const across of [-GOAL_HALF_WIDTH, GOAL_HALF_WIDTH])
        prism(parts.structure, frameAt([along, across], 0.03, 0.03), 0, GOAL_HEIGHT, COLORS.line, COLORS.line)
      prism(parts.structure, frameAt([along, 0], 0.03, GOAL_HALF_WIDTH + 0.03), GOAL_HEIGHT - 0.05, GOAL_HEIGHT, COLORS.line, COLORS.line)
    })
  }
}

function addFloodlights(parts: PocketParts) {
  for (const spot of FLOODLIGHT_SPOTS) {
    asEntity('floodlight', () => {
      lathe(
        parts.structure,
        spot,
        [
          { radius: 0.14, height: -0.1 },
          { radius: 0.08, height: FLOODLIGHT_HEIGHT },
        ],
        6,
        COLORS.mast,
      )
      lathe(
        parts.structure,
        spot,
        [
          { radius: 0.08, height: FLOODLIGHT_HEIGHT - 0.1 },
          { radius: 0.4, height: FLOODLIGHT_HEIGHT },
          { radius: 0.4, height: FLOODLIGHT_HEIGHT + 0.3 },
          { radius: 0, height: FLOODLIGHT_HEIGHT + 0.4 },
        ],
        6,
        COLORS.lamp,
      )
    })
  }
}

function build(parts: PocketParts) {
  addPitch(parts)
  asEntity('building', () => {
    addBowl(parts)
    addRoofFloodlights(parts)
  })
  addFacadeDetails(parts)
  addGoals(parts)
  addFloodlights(parts)
  addArenaSurroundings(parts)
}

export const arena: PocketKit = { build, flatRadius: 11, waterBodies: [], places: {}, walkRoutes: ARENA_WALK_ROUTES }
