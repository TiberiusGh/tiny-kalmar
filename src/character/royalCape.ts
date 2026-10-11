import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three'
import { coloredMesh, groupOf, movedTo } from './accessoryGeometry'

const CAPE_COLOR = '#c9242f'
const ERMINE_COLOR = '#f7f3ea'
const ERMINE_SPOT_COLOR = '#1b1b22'
const CAPE_TOP_WIDTH = 0.36
const CAPE_BOTTOM_WIDTH = 0.6
const CAPE_LENGTH = 0.75
const CAPE_THICKNESS = 0.03
const TRIM_HEIGHT = 0.07
const MANTLE_TOP_RADIUS = 0.14
const MANTLE_BOTTOM_RADIUS = 0.25
const MANTLE_HEIGHT = 0.13
const MANTLE_SPOT_COUNT = 9
const HEM_SPOT_COUNT = 6

function capePanelGeometry() {
  const panel = new BoxGeometry(CAPE_TOP_WIDTH, CAPE_LENGTH, CAPE_THICKNESS)
  const positions = panel.attributes.position
  for (let index = 0; index < positions.count; index++) {
    const widening = positions.getY(index) < 0 ? CAPE_BOTTOM_WIDTH / CAPE_TOP_WIDTH : 1
    positions.setX(index, positions.getX(index) * widening)
  }
  return movedTo(panel, 0, -CAPE_LENGTH / 2, -0.02)
}

function hemTrimGeometry() {
  return movedTo(new BoxGeometry(CAPE_BOTTOM_WIDTH, TRIM_HEIGHT, CAPE_THICKNESS * 1.8), 0, -CAPE_LENGTH + TRIM_HEIGHT / 2, -0.02)
}

function mantleGeometry() {
  return movedTo(new CylinderGeometry(MANTLE_TOP_RADIUS, MANTLE_BOTTOM_RADIUS, MANTLE_HEIGHT, 16, 1, true), 0, -0.02, 0)
}

function spotGeometry(x: number, y: number, z: number) {
  const spot = new SphereGeometry(0.018, 6, 4)
  spot.scale(0.8, 1.7, 0.5)
  return movedTo(spot, x, y, z)
}

function mantleSpotGeometries() {
  return Array.from({ length: MANTLE_SPOT_COUNT }, (_, index) => {
    const angle = (index / MANTLE_SPOT_COUNT) * Math.PI * 2
    const radius = (MANTLE_TOP_RADIUS + MANTLE_BOTTOM_RADIUS) / 2 + 0.012
    return spotGeometry(Math.cos(angle) * radius, -0.02, Math.sin(angle) * radius)
  })
}

function hemSpotGeometries() {
  return Array.from({ length: HEM_SPOT_COUNT }, (_, index) => {
    const x = (index / (HEM_SPOT_COUNT - 1) - 0.5) * CAPE_BOTTOM_WIDTH * 0.85
    return spotGeometry(x, -CAPE_LENGTH + TRIM_HEIGHT / 2, 0.01)
  })
}

export function royalCapeObject() {
  const cape = coloredMesh([capePanelGeometry()], CAPE_COLOR)
  const ermine = coloredMesh([hemTrimGeometry(), mantleGeometry()], ERMINE_COLOR)
  const spots = coloredMesh([...hemSpotGeometries(), ...mantleSpotGeometries()], ERMINE_SPOT_COLOR)
  return groupOf(cape, ermine, spots)
}
