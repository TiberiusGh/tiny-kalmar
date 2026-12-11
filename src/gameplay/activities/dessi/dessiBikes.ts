import { Color, Vector3, type BufferGeometry } from 'three'
import { barPart, boxPart, wheelPart } from './dessiParts'

const TYRE = new Color('#2b2b2b')
const RACK = new Color('#8a949a')
const BIKE_COLORS = ['#c8302f', '#e3b53a', '#3f8f4f', '#2f6fb0', '#e7e3d8'].map((hex) => new Color(hex))
const WHEEL_RADIUS = 0.15
const WHEEL_BASE_HALF = 0.2
const BIKE_BAY_SPACING = 0.34
const RACK_RAIL_HEIGHT = 0.05
const RACK_DIVIDER_HEIGHT = 0.3

function bikeParts(acrossCentre: number, alongPosition: number, deckTop: number, color: Color) {
  const hubHeight = deckTop + WHEEL_RADIUS
  const at = (across: number, height: number) => new Vector3(alongPosition, height, acrossCentre + across)
  const rear = at(-WHEEL_BASE_HALF, hubHeight)
  const front = at(WHEEL_BASE_HALF, hubHeight)
  const pedals = at(0, hubHeight + 0.01)
  const saddle = at(-0.09, hubHeight + 0.24)
  const head = at(0.14, hubHeight + 0.26)
  const bars = [
    [rear, pedals],
    [pedals, saddle],
    [rear, saddle],
    [saddle, head],
    [pedals, head],
    [head, front],
  ]
  return [
    wheelPart([alongPosition, hubHeight, acrossCentre - WHEEL_BASE_HALF], WHEEL_RADIUS, TYRE),
    wheelPart([alongPosition, hubHeight, acrossCentre + WHEEL_BASE_HALF], WHEEL_RADIUS, TYRE),
    ...bars.map(([from, to]) => barPart(from, to, 0.025, color)),
    barPart(head, at(0.14, hubHeight + 0.33), 0.025, color),
    barPart(at(0.14, hubHeight + 0.33).add(new Vector3(-0.1, 0, 0)), at(0.14, hubHeight + 0.33).add(new Vector3(0.1, 0, 0)), 0.025, TYRE),
  ]
}

export function bikeRackParts(deckTop: number, acrossSign: number, alongStart: number, bikeCount: number): BufferGeometry[] {
  const acrossCentre = acrossSign * 0.68
  const rail = (acrossOffset: number) =>
    boxPart(
      [alongStart + (bikeCount * BIKE_BAY_SPACING) / 2 - 0.15, deckTop + RACK_RAIL_HEIGHT / 2, acrossCentre + acrossOffset],
      [bikeCount * BIKE_BAY_SPACING, RACK_RAIL_HEIGHT, 0.04],
      RACK,
    )
  const dividers = Array.from({ length: bikeCount + 1 }, (_, index) =>
    boxPart([alongStart - 0.15 + index * BIKE_BAY_SPACING, deckTop + RACK_DIVIDER_HEIGHT / 2, acrossCentre], [0.025, RACK_DIVIDER_HEIGHT, 0.5], RACK),
  )
  const bikes = Array.from({ length: bikeCount }, (_, index) =>
    bikeParts(acrossCentre, alongStart + index * BIKE_BAY_SPACING, deckTop, BIKE_COLORS[(index + (acrossSign > 0 ? 2 : 0)) % BIKE_COLORS.length]),
  ).flat()
  return [rail(-0.2), rail(0.2), ...dividers, ...bikes]
}
