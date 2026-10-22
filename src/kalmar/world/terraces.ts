import { asEntity } from './sceneEntities'
import { Color } from 'three'
import { pointFromFrame, type OrientedFrame } from '../buildings/orientedFrame'
import { prism } from '../buildings/primitives'
import type { PocketParts } from './pocketKit'
import type { UnitPoint } from '../sphericalGeometry'

export type TerraceSide = 'alongStart' | 'alongEnd' | 'acrossStart' | 'acrossEnd'

export interface TerraceStairs {
  side: TerraceSide
  offset: number
  width: number
}

export interface TerraceDefinition {
  frame: OrientedFrame
  height: number
  topColor?: Color
  stairs: TerraceStairs[]
}

const WALL_COLOR = new Color('#b9b2a2')
const COPING_COLOR = new Color('#d6d0c2')
const STEP_COLOR = new Color('#c9c2b1')
const TOP_COLOR = new Color('#cdbfa5')

const BASE_HEIGHT = -0.3
const MAXIMUM_STEP_RISE = 0.25
const STEP_DEPTH = 0.42
const COPING_MARGIN = 0.06
const COPING_WIDTH = 0.12
const COPING_BOTTOM_DROP = 0.08
const COPING_TOP_RISE = 0.02
const PLINTH_MARGIN = 0.05
const PLINTH_TOP_HEIGHT = 0.08

const SIDE_NORMALS: Record<TerraceSide, readonly [number, number]> = {
  alongStart: [-1, 0],
  alongEnd: [1, 0],
  acrossStart: [0, -1],
  acrossEnd: [0, 1],
}

const SIDE_LATERALS: Record<TerraceSide, readonly [number, number]> = {
  alongStart: [0, 1],
  alongEnd: [0, 1],
  acrossStart: [1, 0],
  acrossEnd: [1, 0],
}

export function addTerrace(parts: PocketParts, terrace: TerraceDefinition): void {
  asEntity('terrace', () => {
    addTerraceBody(parts, terrace)
    for (const stairs of terrace.stairs) {
      addStairs(parts, terrace, stairs)
    }
  })
}

function addTerraceBody(parts: PocketParts, terrace: TerraceDefinition): void {
  const { frame, height } = terrace
  const topColor = terrace.topColor ?? TOP_COLOR
  prism(parts.structure, frame, BASE_HEIGHT, height, WALL_COLOR, topColor)
  for (const strip of copingStrips(expandFrame(frame, COPING_MARGIN))) {
    prism(
      parts.structure,
      strip,
      height - COPING_BOTTOM_DROP,
      height + COPING_TOP_RISE,
      COPING_COLOR,
      COPING_COLOR,
    )
  }
  prism(
    parts.structure,
    expandFrame(frame, PLINTH_MARGIN),
    BASE_HEIGHT,
    PLINTH_TOP_HEIGHT,
    COPING_COLOR,
    COPING_COLOR,
  )
}

function expandFrame(frame: OrientedFrame, margin: number): OrientedFrame {
  return {
    centre: frame.centre,
    alongAxis: frame.alongAxis,
    acrossAxis: frame.acrossAxis,
    halfLength: frame.halfLength + margin,
    halfWidth: frame.halfWidth + margin,
  }
}

function copingStrips(frame: OrientedFrame): OrientedFrame[] {
  const halfCopingWidth = COPING_WIDTH / 2
  const acrossOffset = frame.halfWidth - halfCopingWidth
  const alongOffset = frame.halfLength - halfCopingWidth
  const acrossStripHalfWidth = frame.halfWidth - COPING_WIDTH
  return [
    copingStripAt(frame, 0, acrossOffset, frame.halfLength, halfCopingWidth),
    copingStripAt(frame, 0, -acrossOffset, frame.halfLength, halfCopingWidth),
    copingStripAt(frame, alongOffset, 0, halfCopingWidth, acrossStripHalfWidth),
    copingStripAt(frame, -alongOffset, 0, halfCopingWidth, acrossStripHalfWidth),
  ]
}

function copingStripAt(
  frame: OrientedFrame,
  along: number,
  across: number,
  halfLength: number,
  halfWidth: number,
): OrientedFrame {
  return {
    centre: pointFromFrame(frame, along, across),
    alongAxis: frame.alongAxis,
    acrossAxis: frame.acrossAxis,
    halfLength,
    halfWidth,
  }
}

function addStairs(parts: PocketParts, terrace: TerraceDefinition, stairs: TerraceStairs): void {
  const stepCount = Math.max(1, Math.ceil(terrace.height / MAXIMUM_STEP_RISE))
  const stepRise = terrace.height / stepCount
  for (let stepIndex = 0; stepIndex < stepCount; stepIndex++) {
    const stepTop = terrace.height - stepRise * stepIndex
    const frame = stairFrame(terrace, stairs, stepIndex)
    prism(parts.structure, frame, BASE_HEIGHT, stepTop, STEP_COLOR, STEP_COLOR)
  }
}

function stairFrame(terrace: TerraceDefinition, stairs: TerraceStairs, stepIndex: number): OrientedFrame {
  const halfExtents = stairHalfExtents(stairs.side, stairs.width)
  return {
    centre: stairCentre(terrace.frame, stairs, STEP_DEPTH * (stepIndex + 0.5)),
    alongAxis: terrace.frame.alongAxis,
    acrossAxis: terrace.frame.acrossAxis,
    halfLength: halfExtents.halfLength,
    halfWidth: halfExtents.halfWidth,
  }
}

function stairHalfExtents(side: TerraceSide, width: number): { halfLength: number; halfWidth: number } {
  if (runsAlongSide(side)) {
    return { halfLength: STEP_DEPTH / 2, halfWidth: width / 2 }
  }
  return { halfLength: width / 2, halfWidth: STEP_DEPTH / 2 }
}

function runsAlongSide(side: TerraceSide): boolean {
  return side === 'alongStart' || side === 'alongEnd'
}

function stairCentre(frame: OrientedFrame, stairs: TerraceStairs, outwardDistance: number): UnitPoint {
  const [normalAlong, normalAcross] = SIDE_NORMALS[stairs.side]
  const [lateralAlong, lateralAcross] = SIDE_LATERALS[stairs.side]
  const along = (frame.halfLength + outwardDistance) * normalAlong + stairs.offset * lateralAlong
  const across = (frame.halfWidth + outwardDistance) * normalAcross + stairs.offset * lateralAcross
  return pointFromFrame(frame, along, across)
}
