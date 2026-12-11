import { ConeGeometry, CylinderGeometry, SphereGeometry } from 'three'
import { coloredMesh, groupOf, movedTo } from './accessoryGeometry'

const CROWN_BAND_BOTTOM_RADIUS = 0.115
const CROWN_BAND_TOP_RADIUS = 0.135
const CROWN_BAND_HEIGHT = 0.07
const CROWN_POINT_RADIUS = 0.028
const CROWN_POINT_HEIGHT = 0.075
const CROWN_POINT_COUNT = 6
const CROWN_GEM_RADIUS = 0.016
const CROWN_COLOR = '#f2c54a'
const CROWN_RUBY_COLOR = '#d9262e'
const CROWN_SAPPHIRE_COLOR = '#2f5fd0'

function pointAngle(index: number) {
  return (index / CROWN_POINT_COUNT) * Math.PI * 2
}

function ringPosition(index: number, radius: number) {
  return [Math.cos(pointAngle(index)) * radius, Math.sin(pointAngle(index)) * radius] as const
}

function crownPointGeometry(index: number) {
  const [x, z] = ringPosition(index, CROWN_BAND_TOP_RADIUS)
  return movedTo(new ConeGeometry(CROWN_POINT_RADIUS, CROWN_POINT_HEIGHT, 4), x, CROWN_BAND_HEIGHT / 2 + CROWN_POINT_HEIGHT / 2, z)
}

function crownGemGeometry(index: number, height: number) {
  const [x, z] = ringPosition(index, CROWN_BAND_TOP_RADIUS)
  return movedTo(new SphereGeometry(CROWN_GEM_RADIUS, 8, 6), x, height, z)
}

function crownGemGeometries(gemIndices: number[], height: number) {
  return gemIndices.map((index) => crownGemGeometry(index, height))
}

function indexRange(count: number) {
  return Array.from({ length: count }, (_, index) => index)
}

export function crownObject() {
  const pointIndices = indexRange(CROWN_POINT_COUNT)
  const band = new CylinderGeometry(CROWN_BAND_TOP_RADIUS, CROWN_BAND_BOTTOM_RADIUS, CROWN_BAND_HEIGHT, 14, 1, true)
  const gold = coloredMesh([band, ...pointIndices.map(crownPointGeometry)], CROWN_COLOR)
  const pointTipHeight = CROWN_BAND_HEIGHT / 2 + CROWN_POINT_HEIGHT + CROWN_GEM_RADIUS * 0.5
  const rubies = coloredMesh(
    crownGemGeometries(
      pointIndices.filter((index) => index % 2 === 0),
      pointTipHeight,
    ),
    CROWN_RUBY_COLOR,
  )
  const sapphires = coloredMesh(
    crownGemGeometries(
      pointIndices.filter((index) => index % 2 === 1),
      pointTipHeight,
    ),
    CROWN_SAPPHIRE_COLOR,
  )
  const bandGems = coloredMesh(
    pointIndices.map((index) => crownGemGeometry(index, 0)),
    CROWN_RUBY_COLOR,
  )
  return groupOf(gold, rubies, sapphires, bandGems)
}
