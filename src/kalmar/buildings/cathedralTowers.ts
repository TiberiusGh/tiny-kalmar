import { Color } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { addArchedWindow } from './archedWindow'
import { BODY_HEIGHT, OCHRE, PLINTH_HEIGHT, STONE, TOWER_HALF_SIZE } from './cathedralFacade'
import { circleRing, subFrame, type OrientedFrame } from './orientedFrame'
import { lathe, prism, type LatheStep } from './primitives'
import type { TriangleSoup } from './triangleSoup'
import { localWallSurface, wallPanel } from './wallTrim'

const VERDIGRIS = new Color('#8bb4b5')
const DARK_METAL = new Color('#3e352e')
const OPENING = new Color('#26303a')
const SINK_DEPTH = 0.3
const TOWER_TOP = 4.5
const CORNICE_OVERHANG = 0.08
const QUOIN_WIDTH = 0.12
const QUOIN_OUTSET = 0.03
const BELFRY = { bottom: 3.3, width: 0.32, height: 0.85, surround: 0.06 }
const DRUM_SEGMENTS = 8
const DRUM_RADIUS = 0.46
const DRUM_HEIGHT = 0.8
const DRUM_OPENING = { bottom: 0.12, width: 0.17, height: 0.55, surround: 0.04 }
const DOME_STEPS: [number, number][] = [
  [0.54, 0],
  [0.56, 0.07],
  [0.5, 0.3],
  [0.36, 0.56],
  [0.18, 0.76],
  [0.12, 0.8],
]
const LANTERN_STEPS: [number, number][] = [
  [0.12, 0.8],
  [0.12, 1.05],
]
const LANTERN_CAP_STEPS: [number, number][] = [
  [0.17, 1.05],
  [0.15, 1.12],
  [0.06, 1.28],
]
const URN_STEPS: [number, number][] = [
  [0.03, 1.28],
  [0.07, 1.34],
  [0.06, 1.42],
  [0.03, 1.46],
]
const SPIRE_STEPS: [number, number][] = [
  [0.03, 1.46],
  [0, 2.0],
]

function faceFacings(tower: OrientedFrame): UnitPoint[] {
  const [alongEast, alongNorth] = tower.alongAxis
  const [acrossEast, acrossNorth] = tower.acrossAxis
  return [
    [alongEast, alongNorth],
    [-alongEast, -alongNorth],
    [acrossEast, acrossNorth],
    [-acrossEast, -acrossNorth],
  ]
}

function faceCentre(tower: OrientedFrame, facing: UnitPoint): UnitPoint {
  return [tower.centre[0] + facing[0] * TOWER_HALF_SIZE, tower.centre[1] + facing[1] * TOWER_HALF_SIZE]
}

function addFaceDetails(details: TriangleSoup, tower: OrientedFrame) {
  for (const facing of faceFacings(tower)) {
    const centre = faceCentre(tower, facing)
    const wall = localWallSurface(centre, facing, 1)
    for (const offset of [-1, 1]) {
      const fraction = 0.5 + (offset * (TOWER_HALF_SIZE - QUOIN_WIDTH / 2)) / wall.length
      wallPanel(details, wall, fraction, QUOIN_WIDTH, PLINTH_HEIGHT, TOWER_TOP - PLINTH_HEIGHT, QUOIN_OUTSET, STONE)
    }
    addArchedWindow(details, { ...BELFRY, centre, facing }, { pane: OPENING, surround: STONE })
  }
}

function addShaft(structure: TriangleSoup, tower: OrientedFrame) {
  prism(structure, tower, -SINK_DEPTH, TOWER_TOP, OCHRE, OCHRE)
  const cornice = subFrame(tower, [0, 0], [TOWER_HALF_SIZE + CORNICE_OVERHANG, TOWER_HALF_SIZE + CORNICE_OVERHANG])
  prism(structure, cornice, TOWER_TOP - 0.14, TOWER_TOP, STONE, STONE, true)
  const belt = subFrame(tower, [0, 0], [TOWER_HALF_SIZE + 0.03, TOWER_HALF_SIZE + 0.03])
  prism(structure, belt, BODY_HEIGHT + 0.12, BODY_HEIGHT + 0.22, STONE, STONE, true)
}

function steps(rises: [number, number][], baseHeight: number): LatheStep[] {
  return rises.map(([radius, rise]) => ({ radius, height: baseHeight + rise }))
}

function towerAngle(tower: OrientedFrame) {
  return Math.atan2(tower.alongAxis[1], tower.alongAxis[0])
}

function addDrum(structure: TriangleSoup, details: TriangleSoup, tower: OrientedFrame) {
  const startAngle = towerAngle(tower) + Math.PI / DRUM_SEGMENTS
  lathe(
    structure,
    tower.centre,
    [
      { radius: DRUM_RADIUS, height: TOWER_TOP },
      { radius: DRUM_RADIUS, height: TOWER_TOP + DRUM_HEIGHT },
    ],
    DRUM_SEGMENTS,
    OCHRE,
    startAngle,
  )
  const ring = circleRing(tower.centre, DRUM_RADIUS, DRUM_SEGMENTS, startAngle)
  ring.forEach((start, index) => {
    if (index % 2 === 1) return
    const end = ring[(index + 1) % DRUM_SEGMENTS]
    const middle: UnitPoint = [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2]
    const outwardLength = Math.hypot(middle[0] - tower.centre[0], middle[1] - tower.centre[1])
    const facing: UnitPoint = [(middle[0] - tower.centre[0]) / outwardLength, (middle[1] - tower.centre[1]) / outwardLength]
    addArchedWindow(details, { ...DRUM_OPENING, bottom: TOWER_TOP + DRUM_OPENING.bottom, centre: middle, facing }, { pane: OPENING, surround: STONE })
  })
  const drumCornice = [
    { radius: DRUM_RADIUS, height: TOWER_TOP + DRUM_HEIGHT - 0.08 },
    { radius: DRUM_RADIUS + 0.06, height: TOWER_TOP + DRUM_HEIGHT - 0.04 },
    { radius: DRUM_RADIUS + 0.06, height: TOWER_TOP + DRUM_HEIGHT },
  ]
  lathe(structure, tower.centre, drumCornice, DRUM_SEGMENTS, STONE, startAngle)
}

function addDome(structure: TriangleSoup, tower: OrientedFrame) {
  const base = TOWER_TOP + DRUM_HEIGHT
  const startAngle = towerAngle(tower) + Math.PI / DRUM_SEGMENTS
  lathe(structure, tower.centre, steps(DOME_STEPS, base), DRUM_SEGMENTS, VERDIGRIS, startAngle)
  lathe(structure, tower.centre, steps(LANTERN_STEPS, base), 6, OCHRE)
  lathe(structure, tower.centre, steps(LANTERN_CAP_STEPS, base), 6, VERDIGRIS)
  lathe(structure, tower.centre, steps(URN_STEPS, base), 6, DARK_METAL)
  lathe(structure, tower.centre, steps(SPIRE_STEPS, base), 4, DARK_METAL)
}

export function addCornerTower(structure: TriangleSoup, details: TriangleSoup, bodyFrame: OrientedFrame, along: number, across: number) {
  const tower = subFrame(bodyFrame, [along, across], [TOWER_HALF_SIZE, TOWER_HALF_SIZE])
  addShaft(structure, tower)
  addFaceDetails(details, tower)
  addDrum(structure, details, tower)
  addDome(structure, tower)
}
