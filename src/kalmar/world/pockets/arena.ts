import { Color } from 'three'
import { rectangleRing } from '../../buildings/orientedFrame'
import { lathe, prism, pyramidRoof } from '../../buildings/primitives'
import type { UnitPoint } from '../../sphericalGeometry'
import { addMeadowGrass, addPad, addTrees, frameAt, LAWN_LIFT, PLAZA_LIFT, SAND_LIFT } from '../decor'
import type { PocketKit, PocketParts } from '../pocketKit'

const PITCH_HALF_LENGTH = 5.2
const PITCH_HALF_WIDTH = 3.4
const SECTION_LENGTH = 1.5
const ENTRANCE_HALF_WIDTH = 1.6
const GOAL_HALF_WIDTH = 0.9
const GOAL_HEIGHT = 0.7
const FLOODLIGHT_HEIGHT = 4.6

const COLORS = {
  pitch: new Color('#6fcf6a'),
  pitchStripe: new Color('#63c25f'),
  line: new Color('#fbfbf4'),
  surround: new Color('#e6d9b6'),
  red: new Color('#d63c3c'),
  white: new Color('#f6f2e8'),
  wall: new Color('#ece4cf'),
  roof: new Color('#f4f1e8'),
  post: new Color('#cfd3d8'),
  mast: new Color('#8f98a2'),
  lamp: new Color('#fff2b8'),
  gold: new Color('#f2b63c'),
  goldDark: new Color('#d9921f'),
  ticket: new Color('#c9353b'),
  ticketRoof: new Color('#f1ead8'),
}

const TIER_DEPTH = 0.7
const TIER_TOPS = [0.8, 1.4, 2]
const STAND_GAP = 0.5

function addSectionedBlock(parts: PocketParts, centre: UnitPoint, halfEast: number, halfNorth: number, top: number, colorOffset: number) {
  const isLongAlongEast = halfEast >= halfNorth
  const longHalf = isLongAlongEast ? halfEast : halfNorth
  const sectionCount = Math.max(1, Math.round((longHalf * 2) / SECTION_LENGTH))
  const sectionHalf = longHalf / sectionCount
  for (let section = 0; section < sectionCount; section++) {
    const offset = -longHalf + (section * 2 + 1) * sectionHalf
    const sectionCentre: UnitPoint = isLongAlongEast ? [centre[0] + offset, centre[1]] : [centre[0], centre[1] + offset]
    const color = (section + colorOffset) % 2 === 0 ? COLORS.red : COLORS.white
    prism(parts.structure, frameAt(sectionCentre, isLongAlongEast ? sectionHalf : halfEast, isLongAlongEast ? halfNorth : sectionHalf), -0.2, top, color, color)
  }
}

function addLongStand(parts: PocketParts, side: number) {
  const halfLength = PITCH_HALF_LENGTH + STAND_GAP + TIER_DEPTH * TIER_TOPS.length
  TIER_TOPS.forEach((top, tier) => {
    const across = PITCH_HALF_WIDTH + STAND_GAP + TIER_DEPTH * (tier + 0.5)
    addSectionedBlock(parts, [0, side * across], halfLength, TIER_DEPTH / 2, top, tier)
  })
}

function addEastStand(parts: PocketParts) {
  const halfWidth = PITCH_HALF_WIDTH + STAND_GAP
  TIER_TOPS.forEach((top, tier) => {
    const along = PITCH_HALF_LENGTH + STAND_GAP + TIER_DEPTH * (tier + 0.5)
    addSectionedBlock(parts, [along, 0], TIER_DEPTH / 2, halfWidth, top, tier)
  })
}

function addWestStand(parts: PocketParts) {
  const halfWidth = PITCH_HALF_WIDTH + STAND_GAP
  const blockHalf = (halfWidth - ENTRANCE_HALF_WIDTH) / 2
  TIER_TOPS.forEach((top, tier) => {
    const along = -(PITCH_HALF_LENGTH + STAND_GAP + TIER_DEPTH * (tier + 0.5))
    for (const side of [-1, 1]) addSectionedBlock(parts, [along, side * (ENTRANCE_HALF_WIDTH + blockHalf)], TIER_DEPTH / 2, blockHalf, top, tier)
  })
}

function addCanopy(parts: PocketParts) {
  const across = PITCH_HALF_WIDTH + STAND_GAP + 1.6
  prism(parts.structure, frameAt([0, across], PITCH_HALF_LENGTH + 1, 1.5), 2.9, 3.05, COLORS.roof, COLORS.roof)
  for (const along of [-PITCH_HALF_LENGTH, -2, 2, PITCH_HALF_LENGTH]) prism(parts.structure, frameAt([along, across + 1.4], 0.08, 0.08), 2, 2.9, COLORS.post, COLORS.post)
}

function addPitch(parts: PocketParts) {
  addPad(parts.details, frameAt([0, 0], PITCH_HALF_LENGTH + 0.8, PITCH_HALF_WIDTH + 0.6), LAWN_LIFT, COLORS.surround)
  addPad(parts.details, frameAt([0, 0], PITCH_HALF_LENGTH, PITCH_HALF_WIDTH), SAND_LIFT, COLORS.pitch)
  for (const stripe of [-4.5, -1.5, 1.5, 4.5]) addPad(parts.details, frameAt([stripe, 0], 0.75, PITCH_HALF_WIDTH), SAND_LIFT + 0.004, COLORS.pitchStripe)
  const lineLift = SAND_LIFT + 0.008
  addPad(parts.details, frameAt([0, 0], 0.04, PITCH_HALF_WIDTH), lineLift, COLORS.line)
  for (const side of [-1, 1]) {
    addPad(parts.details, frameAt([0, side * PITCH_HALF_WIDTH], PITCH_HALF_LENGTH, 0.04), lineLift, COLORS.line)
    addPad(parts.details, frameAt([side * PITCH_HALF_LENGTH, 0], 0.04, PITCH_HALF_WIDTH), lineLift, COLORS.line)
    addPad(parts.details, frameAt([side * (PITCH_HALF_LENGTH - 0.9), 0], 0.04, 1.6), lineLift, COLORS.line)
    addPad(parts.details, frameAt([side * (PITCH_HALF_LENGTH - 0.45), 0], 0.45, 0.04), lineLift, COLORS.line)
  }
  const centreCircle = Array.from({ length: 16 }, (_, step): UnitPoint => [Math.cos((step / 16) * Math.PI * 2) * 1.1, Math.sin((step / 16) * Math.PI * 2) * 1.1])
  centreCircle.forEach((point) => addPad(parts.details, frameAt(point, 0.12, 0.04), lineLift, COLORS.line))
}

function addGoals(parts: PocketParts) {
  for (const side of [-1, 1]) {
    const along = side * (PITCH_HALF_LENGTH - 0.15)
    for (const across of [-GOAL_HALF_WIDTH, GOAL_HALF_WIDTH]) prism(parts.structure, frameAt([along, across], 0.05, 0.05), 0, GOAL_HEIGHT, COLORS.line, COLORS.line)
    prism(parts.structure, frameAt([along, 0], 0.05, GOAL_HALF_WIDTH + 0.05), GOAL_HEIGHT - 0.08, GOAL_HEIGHT, COLORS.line, COLORS.line)
  }
}

function addFloodlights(parts: PocketParts) {
  const spots: UnitPoint[] = [[-PITCH_HALF_LENGTH - 2.6, -PITCH_HALF_WIDTH - 3.4], [PITCH_HALF_LENGTH + 2.6, -PITCH_HALF_WIDTH - 3.4], [PITCH_HALF_LENGTH + 2.6, PITCH_HALF_WIDTH + 3.4], [-PITCH_HALF_LENGTH - 2.6, PITCH_HALF_WIDTH + 3.4]]
  for (const spot of spots) {
    lathe(parts.structure, spot, [{ radius: 0.14, height: -0.2 }, { radius: 0.08, height: FLOODLIGHT_HEIGHT }], 6, COLORS.mast)
    prism(parts.structure, frameAt([spot[0], spot[1]], 0.42, 0.14), FLOODLIGHT_HEIGHT, FLOODLIGHT_HEIGHT + 0.5, COLORS.mast, COLORS.lamp)
  }
}

function addGoldenBird(parts: PocketParts) {
  const base: UnitPoint = [-PITCH_HALF_LENGTH - 5.4, 0]
  prism(parts.structure, frameAt(base, 0.55, 0.55), -0.2, 0.7, COLORS.wall, COLORS.wall)
  lathe(parts.structure, base, [{ radius: 0.34, height: 0.7 }, { radius: 0.5, height: 1.05 }, { radius: 0.46, height: 1.4 }, { radius: 0.22, height: 1.65 }, { radius: 0, height: 1.7 }], 8, COLORS.gold)
  lathe(parts.structure, [base[0], base[1] - 0.46], [{ radius: 0.2, height: 1.3 }, { radius: 0.16, height: 1.6 }, { radius: 0.12, height: 1.85 }, { radius: 0, height: 1.9 }], 6, COLORS.gold)
  prism(parts.structure, frameAt([base[0] - 0.62, base[1] - 0.46], 0.2, 0.05), 1.62, 1.72, COLORS.goldDark, COLORS.goldDark)
  prism(parts.structure, frameAt([base[0] + 0.35, base[1]], 0.45, 0.07), 1.25, 1.32, COLORS.goldDark, COLORS.goldDark)
  prism(parts.structure, frameAt([base[0] + 0.35, base[1] + 0.55], 0.3, 0.05), 1.1, 1.3, COLORS.goldDark, COLORS.goldDark)
}

function addTicketBooths(parts: PocketParts) {
  for (const across of [-3.4, 3.4]) {
    const frame = frameAt([-PITCH_HALF_LENGTH - 3.6, across], 0.6, 0.6)
    prism(parts.structure, frame, -0.2, 1.5, COLORS.ticket, COLORS.ticket)
    pyramidRoof(parts.structure, rectangleRing(frame), 1.5, 0.5, 0.1, COLORS.ticketRoof)
  }
}

function build(parts: PocketParts) {
  addPitch(parts)
  addLongStand(parts, -1)
  addLongStand(parts, 1)
  addWestStand(parts)
  addEastStand(parts)
  addCanopy(parts)
  addGoals(parts)
  addFloodlights(parts)
  addGoldenBird(parts)
  addTicketBooths(parts)
  addPad(parts.details, frameAt([-PITCH_HALF_LENGTH - 4.2, 0], 3.2, 6), PLAZA_LIFT, COLORS.surround)
  addTrees(parts, [[-PITCH_HALF_LENGTH - 7.4, 4.5], [-PITCH_HALF_LENGTH - 7.2, -5], [PITCH_HALF_LENGTH + 5.4, 8.6], [PITCH_HALF_LENGTH + 6, -8.4]], 6100)
  addMeadowGrass(parts, frameAt([0, 0], 16, 11), 110, 6201)
}

export const arena: PocketKit = { build, flatRadius: 12, waterBodies: [], places: {} }
