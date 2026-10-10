import { Color } from 'three'
import { hippedRoof, prism, surfacePoint } from '../../buildings/primitives'
import type { TriangleSoup } from '../../buildings/triangleSoup'
import type { UnitPoint } from '../../sphericalGeometry'
import { addDiscPad, addMeadowGrass, addTrees, frameAt, PLAZA_LIFT } from '../decor'
import type { PocketKit, PocketParts } from '../pocketKit'
import { addSlantedBox } from '../slantedBox'

export const BRIDGE_HALF_LENGTH = 16
const MIDDLE_HALF_LENGTH = 3.6
const MIDDLE_HEIGHT = 3.3
const FOOT_HEIGHT = 0.04
const DECK_HALF_WIDTH = 1.35
const GIRDER_THICKNESS = 0.5
const SEGMENT_LENGTH = 1.2
const PIER_SPACING = 3.6
const PIER_BOTTOM_HEIGHT = -1
const RAIL_HEIGHT = 0.6
const RAIL_HALF_WIDTH = 0.06
const POST_SPACING = 1.8
const GATE_HEIGHT = 2
const MILL_BASE: UnitPoint = [-23, 5]
const SAIL_COUNT = 4
const SAIL_LENGTH = 2.3
const SAIL_HALF_WIDTH = 0.28
const SAIL_HUB_HEIGHT = 1.9

const COLORS = {
  asphalt: new Color('#757a84'),
  girder: new Color('#f0ece0'),
  pier: new Color('#e4dfd0'),
  rail: new Color('#d8d4c8'),
  gate: new Color('#f4f1e8'),
  gateStripe: new Color('#c8453d'),
  gravel: new Color('#ecdcb4'),
  millStone: new Color('#b9b3a4'),
  millWall: new Color('#f3eee0'),
  millRoof: new Color('#33302f'),
  millBeam: new Color('#4a3b34'),
  sailCloth: new Color('#f7f3e6'),
  hay: new Color('#e6c76a'),
}

function deckHeightAt(point: UnitPoint) {
  const distance = Math.abs(point[0])
  if (distance <= MIDDLE_HALF_LENGTH) return FOOT_HEIGHT + MIDDLE_HEIGHT
  const progress = (BRIDGE_HALF_LENGTH - distance) / (BRIDGE_HALF_LENGTH - MIDDLE_HALF_LENGTH)
  return FOOT_HEIGHT + MIDDLE_HEIGHT * (1 - Math.cos(Math.PI * progress)) * 0.5
}

function girderBottomAt(point: UnitPoint) {
  return deckHeightAt(point) - GIRDER_THICKNESS
}

function bridgeStations() {
  const count = Math.round((BRIDGE_HALF_LENGTH * 2) / SEGMENT_LENGTH)
  return Array.from({ length: count + 1 }, (_, step): number => -BRIDGE_HALF_LENGTH + (step / count) * BRIDGE_HALF_LENGTH * 2)
}

function addDeck(soup: TriangleSoup) {
  const stations = bridgeStations()
  stations.slice(0, -1).forEach((from, index) => {
    addSlantedBox(soup, {
      start: [from, 0],
      end: [stations[index + 1], 0],
      halfWidth: DECK_HALF_WIDTH,
      bottomHeightAt: girderBottomAt,
      topHeightAt: deckHeightAt,
      sideColor: COLORS.girder,
      topColor: COLORS.asphalt,
      hasEndCaps: index === 0 || index === stations.length - 2,
    })
  })
}

function addRails(soup: TriangleSoup) {
  const stations = bridgeStations().slice(1, -1)
  for (const side of [-1, 1]) {
    const across = side * (DECK_HALF_WIDTH - RAIL_HALF_WIDTH)
    stations.slice(0, -1).forEach((from, index) => {
      addSlantedBox(soup, {
        start: [from, across],
        end: [stations[index + 1], across],
        halfWidth: RAIL_HALF_WIDTH,
        bottomHeightAt: (point) => deckHeightAt(point) + RAIL_HEIGHT - 0.1,
        topHeightAt: (point) => deckHeightAt(point) + RAIL_HEIGHT,
        sideColor: COLORS.rail,
        topColor: COLORS.rail,
        hasEndCaps: index === 0 || index === stations.length - 2,
      })
    })
    for (let along = -BRIDGE_HALF_LENGTH + POST_SPACING; along < BRIDGE_HALF_LENGTH - 0.5; along += POST_SPACING) {
      const frame = frameAt([along, across], 0.07, 0.07)
      prism(soup, frame, deckHeightAt([along, 0]), deckHeightAt([along, 0]) + RAIL_HEIGHT, COLORS.rail, COLORS.rail)
    }
  }
}

function addPiers(soup: TriangleSoup) {
  for (let along = PIER_SPACING; along < BRIDGE_HALF_LENGTH - 2; along += PIER_SPACING) {
    for (const side of [-1, 1]) {
      const frame = frameAt([side * along, 0], 0.4, DECK_HALF_WIDTH * 0.7)
      prism(soup, frame, PIER_BOTTOM_HEIGHT, girderBottomAt([side * along, 0]) + 0.05, COLORS.pier, COLORS.pier)
    }
  }
}

function addHighSpanGate(soup: TriangleSoup) {
  const topHeight = deckHeightAt([0, 0]) + GATE_HEIGHT
  for (const along of [-MIDDLE_HALF_LENGTH, MIDDLE_HALF_LENGTH]) {
    for (const side of [-1, 1]) {
      prism(soup, frameAt([along, side * (DECK_HALF_WIDTH - 0.1)], 0.12, 0.12), deckHeightAt([0, 0]), topHeight, COLORS.gate, COLORS.gate)
    }
    prism(soup, frameAt([along, 0], 0.15, DECK_HALF_WIDTH), topHeight, topHeight + 0.3, COLORS.gateStripe, COLORS.gateStripe)
  }
}

function addLanding(parts: PocketParts, side: number) {
  addDiscPad(parts.details, [side * (BRIDGE_HALF_LENGTH + 2.2), 0], 2.4, PLAZA_LIFT, COLORS.gravel)
}

function addSail(soup: TriangleSoup, hub: UnitPoint, angle: number) {
  const armDirection: UnitPoint = [Math.sin(angle), Math.cos(angle)]
  const armSide: UnitPoint = [Math.cos(angle), -Math.sin(angle)]
  const corner = (distance: number, side: number) =>
    surfacePoint(
      [hub[0], hub[1] + armDirection[0] * distance + armSide[0] * side],
      SAIL_HUB_HEIGHT + armDirection[1] * distance + armSide[1] * side,
    )
  const cloth = [corner(0.3, 0.06), corner(0.3, SAIL_HALF_WIDTH * 2), corner(SAIL_LENGTH, SAIL_HALF_WIDTH * 2), corner(SAIL_LENGTH, 0.06)]
  const beam = [corner(0.3, -0.06), corner(0.3, 0.06), corner(SAIL_LENGTH, 0.06), corner(SAIL_LENGTH, -0.06)]
  const forward = surfacePoint([hub[0] + 1, hub[1]], 0).sub(surfacePoint(hub, 0))
  for (const facing of [forward, forward.clone().negate()]) {
    soup.addFacingTriangle(cloth[0], cloth[1], cloth[2], facing, COLORS.sailCloth)
    soup.addFacingTriangle(cloth[0], cloth[2], cloth[3], facing, COLORS.sailCloth)
    soup.addFacingTriangle(beam[0], beam[1], beam[2], facing, COLORS.millBeam)
    soup.addFacingTriangle(beam[0], beam[2], beam[3], facing, COLORS.millBeam)
  }
}

function addWindmill(parts: PocketParts) {
  const bodyFrame = frameAt(MILL_BASE, 0.85, 0.8)
  prism(parts.structure, frameAt(MILL_BASE, 1.05, 1), -0.3, 0.4, COLORS.millStone, COLORS.millStone)
  prism(parts.structure, bodyFrame, 0.4, 2.5, COLORS.millWall, COLORS.millWall)
  hippedRoof(parts.structure, frameAt(MILL_BASE, 0.85, 0.8, 90), 2.5, 0.9, 0.12, COLORS.millRoof)
  const hub: UnitPoint = [MILL_BASE[0] + 0.95, MILL_BASE[1]]
  prism(parts.structure, frameAt(hub, 0.12, 0.12), SAIL_HUB_HEIGHT - 0.12, SAIL_HUB_HEIGHT + 0.12, COLORS.millBeam, COLORS.millBeam)
  for (let sail = 0; sail < SAIL_COUNT; sail++) addSail(parts.structure, hub, Math.PI / 6 + (sail * Math.PI * 2) / SAIL_COUNT)
  addSlantedBox(parts.structure, {
    start: [MILL_BASE[0] - 0.9, MILL_BASE[1]],
    end: [MILL_BASE[0] - 3.2, MILL_BASE[1]],
    halfWidth: 0.07,
    bottomHeightAt: ([along]) => 0.2 + (MILL_BASE[0] - 0.9 - along) * 0.1,
    topHeightAt: ([along]) => 0.38 + (MILL_BASE[0] - 0.9 - along) * 0.1,
    sideColor: COLORS.millBeam,
    topColor: COLORS.millBeam,
    hasEndCaps: true,
  })
  parts.footprints.push({ position: surfacePoint(MILL_BASE, 0), radius: 1.3 })
}

function addHayBales(parts: PocketParts) {
  const bales: UnitPoint[] = [[-20.5, 8.5], [-19.3, 9.1]]
  for (const bale of bales) prism(parts.structure, frameAt(bale, 0.4, 0.4), 0, 0.6, COLORS.hay, COLORS.hay)
}

function build(parts: PocketParts) {
  addDeck(parts.structure)
  addRails(parts.structure)
  addPiers(parts.structure)
  addHighSpanGate(parts.structure)
  addLanding(parts, -1)
  addLanding(parts, 1)
  addWindmill(parts)
  addHayBales(parts)
  addTrees(parts, [[-27, 1], [-26, 10], [-28, -7], [20, 7], [22, -7], [19, 11]], 4200)
  addMeadowGrass(parts, frameAt([-22, 4], 7, 9), 160, 4301)
  addMeadowGrass(parts, frameAt([21, 0], 5, 10), 90, 4302)
}

export const olandsBridge: PocketKit = {
  build,
  flatRadius: 12,
  places: {},
  waterBodies: [
    {
      points: [[1.5, -34], [-1.5, -20], [0.6, -8], [0, 8], [-0.8, 20], [0.5, 30]],
      radii: [2.2, 5.2, 5.6, 5.6, 5.2, 2.2],
    },
  ],
}
