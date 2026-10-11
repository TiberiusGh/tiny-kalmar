import { BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three'
import { coloredMesh, groupOf, movedTo } from './accessoryGeometry'

const FRAME_COLOR = '#1d1a1c'
const BEARD_COLOR = '#5b4032'
const BEARD_HALF_WIDTH = 0.078
const BEARD_DEPTH = 0.124
const BEARD_TAPER = 0.78
const BEARD_HEIGHT = 0.06
const LENS_RADIUS = 0.03
const LENS_SPACING = 0.038
const TEMPLE_LENGTH = 0.1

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

export function beardObject() {
  const jawline = new CylinderGeometry(1, BEARD_TAPER, BEARD_HEIGHT, 14, 1, true, -Math.PI / 2, Math.PI)
  jawline.scale(BEARD_HALF_WIDTH, 1, BEARD_DEPTH)
  const chin = new SphereGeometry(1, 14, 6, -Math.PI / 2, Math.PI, Math.PI / 2, Math.PI / 2)
  chin.scale(BEARD_HALF_WIDTH * BEARD_TAPER, 0.03, BEARD_DEPTH * BEARD_TAPER)
  return groupOf(coloredMesh([jawline, movedTo(chin, 0, -BEARD_HEIGHT / 2, 0)], BEARD_COLOR))
}
