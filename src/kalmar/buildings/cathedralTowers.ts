import { Color } from 'three'
import { addWindow, addWindowRow } from './facade'
import { rectangleRing, subFrame, type OrientedFrame } from './orientedFrame'
import { lathe, prism, type LatheStep } from './primitives'
import type { TriangleSoup } from './triangleSoup'
import { BODY_HEIGHT, STONE } from './cathedralFacade'

const STUCCO = new Color('#edbb68')
const COPPER = new Color('#6fa08c')
const FINIAL = new Color('#3e352e')
const SINK_DEPTH = 0.3
const TOWER_HALF_SIZE = 0.55
const FRONT_TOWER_HEIGHT = 5.2
const FRONT_DOME_SCALE = 1.3
const BACK_DOME_SCALE = 0.95
const BACK_TOWER_HEIGHT = 4.2
const DRUM_SEGMENTS = 8
const DRUM_START_ANGLE = Math.PI / 8
const LOWER_TOWER_WINDOW = { bottomHeight: 1.0, width: 0.24, height: 0.7, spacing: 1 }
const BELFRY_WINDOW = { bottomHeight: 3.2, width: 0.26, height: 0.9, spacing: 1 }
const CLOCK_FACE = { bottomHeight: 4.35, width: 0.4, height: 0.4, spacing: 1 }
const STONE_DRESSING = { trim: STONE }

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

export function addCornerTower(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame, along: number, across: number, isFront: boolean) {
  const height = isFront ? FRONT_TOWER_HEIGHT : BACK_TOWER_HEIGHT
  const sizeScale = isFront ? FRONT_DOME_SCALE : BACK_DOME_SCALE
  const tower = subFrame(bodyFrame, [along, across], [TOWER_HALF_SIZE, TOWER_HALF_SIZE])
  const cornice = subFrame(bodyFrame, [along, across], [TOWER_HALF_SIZE + 0.07, TOWER_HALF_SIZE + 0.07])
  prism(structure, tower, -SINK_DEPTH, height, STUCCO, STUCCO)
  prism(structure, cornice, height - 0.14, height, STONE, STONE)
  prism(structure, cornice, BODY_HEIGHT - 0.1, BODY_HEIGHT + 0.05, STONE, STONE)
  const ring = rectangleRing(tower)
  ring.forEach((start, index) => {
    const end = ring[(index + 1) % ring.length]
    addWindowRow(details, start, end, LOWER_TOWER_WINDOW, -1, STONE_DRESSING)
    addWindowRow(details, start, end, BELFRY_WINDOW, -1, STONE_DRESSING)
    if (isFront) addWindow(details, start, end, 0.5, CLOCK_FACE, STONE_DRESSING)
  })
  addLanternDome(structure, tower, height + 0.8 * sizeScale, sizeScale)
}
