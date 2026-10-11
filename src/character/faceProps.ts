import { BoxGeometry, MathUtils, TorusGeometry, Vector3 } from 'three'
import { coloredMesh, gridGeometry, groupOf, movedTo } from './accessoryGeometry'

const FRAME_COLOR = '#1d1a1c'
const BEARD_COLOR = '#a68d7e'
const BEARD_GLOW_SHARE = 0.45
const SIDE_HAIR_COLOR = '#6a4a38'
const SIDE_HAIR_GLOW_SHARE = 0.45
const LENS_RADIUS = 0.03
const LENS_SPACING = 0.038
const TEMPLE_LENGTH = 0.1

const BEARD_COLUMNS = 14
const BEARD_ROWS = 3
const BEARD_SPAN_DEGREES = 94
const BEARD_OFFSET = 0.007
const EDGE_JITTER = 0.004
const SIDE_HAIR_COLUMNS = 12
const SIDE_HAIR_ROWS = 3
const SIDE_HAIR_SPAN_DEGREES = 98
const SIDE_HAIR_OFFSET = 0.012

interface HeadRadii {
  sideways: number
  forward: number
  backward: number
}

const HEAD_RADII_BY_HEIGHT: [number, HeadRadii][] = [
  [-0.01, { sideways: 0.045, forward: 0.1, backward: 0.05 }],
  [0.025, { sideways: 0.064, forward: 0.113, backward: 0.063 }],
  [0.05, { sideways: 0.077, forward: 0.122, backward: 0.08 }],
  [0.075, { sideways: 0.098, forward: 0.112, backward: 0.098 }],
  [0.1, { sideways: 0.105, forward: 0.12, backward: 0.1 }],
  [0.125, { sideways: 0.098, forward: 0.12, backward: 0.105 }],
  [0.15, { sideways: 0.092, forward: 0.11, backward: 0.104 }],
  [0.175, { sideways: 0.086, forward: 0.1, backward: 0.096 }],
  [0.2, { sideways: 0.074, forward: 0.08, backward: 0.075 }],
  [0.225, { sideways: 0.045, forward: 0.06, backward: 0.06 }],
]

function headRadiiAt(height: number): HeadRadii {
  const lastIndex = HEAD_RADII_BY_HEIGHT.length - 1
  const upperIndex = HEAD_RADII_BY_HEIGHT.findIndex(([tableHeight]) => tableHeight >= height)
  if (upperIndex === 0) return HEAD_RADII_BY_HEIGHT[0][1]
  if (upperIndex === -1) return HEAD_RADII_BY_HEIGHT[lastIndex][1]
  const [lowerHeight, lower] = HEAD_RADII_BY_HEIGHT[upperIndex - 1]
  const [upperHeight, upper] = HEAD_RADII_BY_HEIGHT[upperIndex]
  const blend = (height - lowerHeight) / (upperHeight - lowerHeight)
  return {
    sideways: MathUtils.lerp(lower.sideways, upper.sideways, blend),
    forward: MathUtils.lerp(lower.forward, upper.forward, blend),
    backward: MathUtils.lerp(lower.backward, upper.backward, blend),
  }
}

function lensRim(side: number) {
  return movedTo(new TorusGeometry(LENS_RADIUS, 0.005, 6, 16), side * LENS_SPACING, 0, 0)
}

function temple(side: number) {
  return movedTo(new BoxGeometry(0.008, 0.008, TEMPLE_LENGTH), side * (LENS_SPACING + LENS_RADIUS), 0, -TEMPLE_LENGTH / 2)
}

export function glassesObject() {
  const bridge = movedTo(new BoxGeometry(LENS_SPACING * 2 - LENS_RADIUS * 2 + 0.01, 0.008, 0.008), 0, 0.01, 0)
  return groupOf(coloredMesh([lensRim(-1), lensRim(1), bridge, temple(-1), temple(1)], FRAME_COLOR))
}

function spanAngle(column: number, columnCount: number, spanDegrees: number) {
  return MathUtils.degToRad(spanDegrees) * (column / columnCount - 0.5) * 2
}

function distanceFromCentre(angle: number, spanDegrees: number) {
  return Math.abs(angle) / MathUtils.degToRad(spanDegrees)
}

function edgeJitter(column: number) {
  return column % 2 === 0 ? EDGE_JITTER : -EDGE_JITTER
}

function beardPoint(column: number, row: number) {
  const angle = spanAngle(column, BEARD_COLUMNS, BEARD_SPAN_DEGREES)
  const sideness = distanceFromCentre(angle, BEARD_SPAN_DEGREES)
  const bottom = -0.005 + 0.07 * sideness ** 2
  const top = 0.03 + 0.055 * sideness + edgeJitter(column)
  const height = MathUtils.lerp(bottom, top, row / BEARD_ROWS)
  const radii = headRadiiAt(height)
  return new Vector3(
    (radii.sideways + BEARD_OFFSET) * Math.sin(angle),
    height,
    (radii.forward + BEARD_OFFSET) * Math.cos(angle),
  )
}

export function beardObject() {
  return groupOf(coloredMesh([gridGeometry(BEARD_COLUMNS, BEARD_ROWS, beardPoint)], BEARD_COLOR, BEARD_GLOW_SHARE))
}

function sideHairPoint(column: number, row: number) {
  const angle = spanAngle(column, SIDE_HAIR_COLUMNS, SIDE_HAIR_SPAN_DEGREES)
  const sideness = distanceFromCentre(angle, SIDE_HAIR_SPAN_DEGREES)
  const bottom = 0.035 + 0.075 * sideness ** 2
  const top = 0.155 - 0.02 * sideness + edgeJitter(column)
  const height = MathUtils.lerp(bottom, top, row / SIDE_HAIR_ROWS)
  const radii = headRadiiAt(height)
  return new Vector3(
    -(radii.sideways + SIDE_HAIR_OFFSET) * Math.sin(angle),
    height,
    -(radii.backward + SIDE_HAIR_OFFSET) * Math.cos(angle),
  )
}

export function sideHairObject() {
  return groupOf(coloredMesh([gridGeometry(SIDE_HAIR_COLUMNS, SIDE_HAIR_ROWS, sideHairPoint)], SIDE_HAIR_COLOR, SIDE_HAIR_GLOW_SHARE))
}
