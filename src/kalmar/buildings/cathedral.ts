import { Color } from 'three'
import { addDoor, addWindowRow } from './facade'
import { rectangleRing, subFrame, type OrientedFrame } from './orientedFrame'
import { constantHeight, hippedRoof, lathe, prism, pyramidRoof, wallBand, type LatheStep } from './primitives'
import type { TriangleSoup } from './triangleSoup'

const STUCCO = new Color('#d9a25e')
const PLINTH = new Color('#81745f')
const BELT = new Color('#b7a999')
const SLATE = new Color('#3e352e')
const COPPER = new Color('#8bb4b5')
const FINIAL = new Color('#3e352e')
const DOOR = new Color('#3f4a42')
const BODY_HEIGHT = 3
const PLINTH_HEIGHT = 0.35
const SINK_DEPTH = 0.3
const ROOF_RISE = 1.5
const ROOF_OVERHANG = 0.14
const TOWER_HALF_SIZE = 0.55
const FRONT_TOWER_HEIGHT = 5.6
const BACK_TOWER_HEIGHT = 4.2
const DRUM_SEGMENTS = 8
const DRUM_START_ANGLE = Math.PI / 8
const PORCH = { halfLength: 0.9, halfWidth: 0.3, height: 1.7 }
const LOWER_WINDOWS = { bottomHeight: 0.45, width: 0.3, height: 0.8, spacing: 0.9 }
const UPPER_WINDOWS = { bottomHeight: 1.55, width: 0.3, height: 1.1, spacing: 0.9 }
const TOWER_SLITS = { bottomHeight: 2.6, width: 0.16, height: 0.7, spacing: 0.6 }

const DOME_STEPS = [
  { radius: 0.62, rise: 0 },
  { radius: 0.66, rise: 0.1 },
  { radius: 0.56, rise: 0.3 },
  { radius: 0.4, rise: 0.62 },
  { radius: 0.22, rise: 0.95 },
  { radius: 0.16, rise: 1.05 },
  { radius: 0.16, rise: 1.4 },
  { radius: 0.24, rise: 1.46 },
  { radius: 0.06, rise: 1.7 },
  { radius: 0, rise: 2.3 },
]

function domeProfile(baseHeight: number, sizeScale: number): LatheStep[] {
  return DOME_STEPS.map((step) => ({ radius: step.radius * sizeScale, height: baseHeight + step.rise * sizeScale }))
}

function addLanternDome(structure: TriangleSoup, frame: OrientedFrame, baseHeight: number, sizeScale: number) {
  const drumProfile = [{ radius: 0.5 * sizeScale, height: baseHeight - 0.8 * sizeScale }, { radius: 0.5 * sizeScale, height: baseHeight }]
  lathe(structure, frame.centre, drumProfile, DRUM_SEGMENTS, STUCCO, DRUM_START_ANGLE)
  lathe(structure, frame.centre, domeProfile(baseHeight, sizeScale), DRUM_SEGMENTS, COPPER, DRUM_START_ANGLE)
  lathe(structure, frame.centre, [{ radius: 0.2 * sizeScale, height: baseHeight + 1.44 * sizeScale }, { radius: 0.2 * sizeScale, height: baseHeight + 1.5 * sizeScale }], DRUM_SEGMENTS, FINIAL, DRUM_START_ANGLE)
}

function addCornerTower(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame, along: number, across: number, height: number) {
  const tower = subFrame(bodyFrame, [along, across], [TOWER_HALF_SIZE, TOWER_HALF_SIZE])
  const cornice = subFrame(bodyFrame, [along, across], [TOWER_HALF_SIZE + 0.07, TOWER_HALF_SIZE + 0.07])
  prism(structure, tower, -SINK_DEPTH, height, STUCCO, STUCCO)
  prism(structure, cornice, height - 0.14, height, BELT, BELT)
  prism(structure, cornice, BODY_HEIGHT - 0.1, BODY_HEIGHT + 0.05, BELT, BELT)
  const ring = rectangleRing(tower)
  ring.forEach((start, index) => addWindowRow(details, start, ring[(index + 1) % ring.length], TOWER_SLITS))
  addLanternDome(structure, tower, height + 0.8 * (height / FRONT_TOWER_HEIGHT), height / FRONT_TOWER_HEIGHT)
}

function addPorch(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame) {
  const porch = subFrame(bodyFrame, [0, -bodyFrame.halfWidth - PORCH.halfWidth + 0.05], [PORCH.halfLength, PORCH.halfWidth])
  prism(structure, porch, -SINK_DEPTH, PORCH.height, STUCCO, STUCCO)
  pyramidRoof(structure, rectangleRing(porch), PORCH.height, 0.6, 0.1, SLATE)
  const porchRing = rectangleRing(porch)
  addDoor(details, porchRing[0], porchRing[1], 0.5, 0.75, 1.15, DOOR)
}

function addCornice(structure: TriangleSoup, bodyFrame: OrientedFrame) {
  const cornice = subFrame(bodyFrame, [0, 0], [bodyFrame.halfLength + 0.06, bodyFrame.halfWidth + 0.06])
  prism(structure, cornice, BODY_HEIGHT - 0.14, BODY_HEIGHT, BELT, BELT)
}

export function addCathedral(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame) {
  const bodyRing = rectangleRing(bodyFrame)
  wallBand(structure, bodyRing, constantHeight(-SINK_DEPTH), constantHeight(PLINTH_HEIGHT), PLINTH)
  wallBand(structure, bodyRing, constantHeight(PLINTH_HEIGHT), constantHeight(BODY_HEIGHT), STUCCO)
  hippedRoof(structure, bodyFrame, BODY_HEIGHT, ROOF_RISE, ROOF_OVERHANG, SLATE)
  for (const [startIndex, endIndex] of [[2, 3], [1, 2], [3, 0]]) {
    addWindowRow(details, bodyRing[startIndex], bodyRing[endIndex], LOWER_WINDOWS)
    addWindowRow(details, bodyRing[startIndex], bodyRing[endIndex], UPPER_WINDOWS)
  }
  addCornice(structure, bodyFrame)
  addPorch(structure, details, bodyFrame)
  const alongOffset = bodyFrame.halfLength - TOWER_HALF_SIZE
  const acrossOffset = bodyFrame.halfWidth - TOWER_HALF_SIZE
  for (const alongSign of [-1, 1]) {
    addCornerTower(structure, details, bodyFrame, alongSign * alongOffset, -acrossOffset, FRONT_TOWER_HEIGHT)
    addCornerTower(structure, details, bodyFrame, alongSign * alongOffset, acrossOffset, BACK_TOWER_HEIGHT)
  }
}
