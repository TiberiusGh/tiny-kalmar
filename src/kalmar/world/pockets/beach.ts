import { Color } from 'three'
import { addDoor } from '../../buildings/facade'
import { rectangleRing } from '../../buildings/orientedFrame'
import { hippedRoof, lathe, prism } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { addPad, frameAt, SAND_LIFT } from '../decor'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addSeaside } from './beach/seaside'

const PIER_START = 0.4
const PIER_END = 10
const PIER_HEIGHT = 0.16
const PIER_HALF_WIDTH = 0.6
const PILE_SPACING = 1.6
const PIER_HEAD_HALF_SIZE = 1.3
const BATH_HOUSE_CENTRE: UnitPoint = [-3.2, 5.4]
const BATH_HOUSE_HALF_LENGTH = 1.4
const BATH_HOUSE_HALF_DEPTH = 1
const BATH_HOUSE_HEIGHT = 1.7
const STRIPE_COUNT = 8

const COLORS = {
  sand: new Color('#f3e3b0'),
  plank: new Color('#c9955c'),
  plankDark: new Color('#a87a47'),
  pile: new Color('#6f5236'),
  stripeRed: new Color('#d9544c'),
  stripeWhite: new Color('#f7f3e8'),
  roof: new Color('#35566b'),
  door: new Color('#35566b'),
  umbrellaPole: new Color('#e8e2d0'),
  buoyRed: new Color('#d9544c'),
}
const TOWEL_COLORS = ['#f06a8b', '#4fa7d9', '#f5c542', '#7cc576']
const UMBRELLAS: { point: UnitPoint; color: Color }[] = [
  { point: [-2, -2.6], color: new Color('#d9544c') },
  { point: [-1.8, 2.2], color: new Color('#4fa7d9') },
  { point: [-2.6, -5.8], color: new Color('#f5c542') },
  { point: [1.8, 2.4], color: new Color('#7cc576') },
  { point: [2, -2.4], color: new Color('#f06a8b') },
  { point: [-3, 0.2], color: new Color('#b58be0') },
]

function addPier(parts: PocketParts) {
  const length = PIER_END - PIER_START
  const centreAlong = (PIER_START + PIER_END) / 2
  prism(parts.structure, frameAt([centreAlong, 0], length / 2, PIER_HALF_WIDTH), PIER_HEIGHT - 0.12, PIER_HEIGHT, COLORS.plank, COLORS.plank)
  prism(parts.structure, frameAt([PIER_END, 0], PIER_HEAD_HALF_SIZE, PIER_HEAD_HALF_SIZE * 1.4), PIER_HEIGHT - 0.12, PIER_HEIGHT, COLORS.plank, COLORS.plank)
  for (let along = PIER_START + 0.3; along < PIER_END + PIER_HEAD_HALF_SIZE; along += 0.5) {
    const halfWidth = along > PIER_END - PIER_HEAD_HALF_SIZE ? PIER_HEAD_HALF_SIZE * 1.4 : PIER_HALF_WIDTH
    prism(parts.details, frameAt([along, 0], 0.03, halfWidth), PIER_HEIGHT, PIER_HEIGHT + 0.01, COLORS.plankDark, COLORS.plankDark)
  }
  for (let along = PIER_START + 1; along < PIER_END + PIER_HEAD_HALF_SIZE; along += PILE_SPACING) {
    const side = along > PIER_END - PIER_HEAD_HALF_SIZE ? PIER_HEAD_HALF_SIZE * 1.4 - 0.1 : PIER_HALF_WIDTH - 0.1
    for (const sign of [-1, 1]) prism(parts.structure, frameAt([along, sign * side], 0.08, 0.08), -1, PIER_HEIGHT + 0.45, COLORS.pile, COLORS.pile)
  }
  prism(parts.structure, frameAt([PIER_END + PIER_HEAD_HALF_SIZE - 0.15, 0], 0.08, 0.2), PIER_HEIGHT, PIER_HEIGHT + 0.5, COLORS.buoyRed, COLORS.stripeWhite)
}

function addBathHouse(parts: PocketParts) {
  const stripeHalf = BATH_HOUSE_HALF_LENGTH / STRIPE_COUNT
  for (let stripe = 0; stripe < STRIPE_COUNT; stripe++) {
    const north = BATH_HOUSE_CENTRE[1] - BATH_HOUSE_HALF_LENGTH + (stripe * 2 + 1) * stripeHalf
    const color = stripe % 2 === 0 ? COLORS.stripeRed : COLORS.stripeWhite
    prism(parts.structure, frameAt([BATH_HOUSE_CENTRE[0], north], BATH_HOUSE_HALF_DEPTH, stripeHalf), -0.2, BATH_HOUSE_HEIGHT, color, color)
  }
  hippedRoof(parts.structure, frameAt(BATH_HOUSE_CENTRE, BATH_HOUSE_HALF_LENGTH, BATH_HOUSE_HALF_DEPTH, 90), BATH_HOUSE_HEIGHT, 0.75, 0.15, COLORS.roof)
  const ring = rectangleRing(frameAt(BATH_HOUSE_CENTRE, BATH_HOUSE_HALF_LENGTH, BATH_HOUSE_HALF_DEPTH, 90))
  addDoor(parts.details, ring[0], ring[1], 0.5, 0.55, 1, COLORS.door)
}

function addUmbrellas(parts: PocketParts) {
  for (const { point, color } of UMBRELLAS) {
    lathe(parts.structure, point, [{ radius: 0.04, height: 0 }, { radius: 0.04, height: 1.35 }], 5, COLORS.umbrellaPole)
    lathe(parts.structure, point, [{ radius: 0.85, height: 1.2 }, { radius: 0.55, height: 1.5 }, { radius: 0, height: 1.68 }], 8, color)
  }
}

function addTowels(parts: PocketParts) {
  const spots: UnitPoint[] = [[-1.2, -3.2], [-0.4, 2.8], [-1.9, -6.6], [2.6, -1.2], [1.4, 4.2], [2.8, -3.8]]
  spots.forEach((spot, index) => addPad(parts.details, frameAt(spot, 0.5, 0.28, (index * 37) % 90), SAND_LIFT + 0.01, new Color(TOWEL_COLORS[index % TOWEL_COLORS.length])))
}

function build(parts: PocketParts) {
  addPad(parts.details, frameAt([-1, 0], 5, 7.5), SAND_LIFT, COLORS.sand)
  addPier(parts)
  addBathHouse(parts)
  addUmbrellas(parts)
  addTowels(parts)
  addSeaside(parts)
}

export const beach: PocketKit = {
  build,
  flatRadius: 12,
  places: {},
  waterBodies: [{ points: [[11, -1], [11.5, 5]], radii: [7, 6.5] }],
}
