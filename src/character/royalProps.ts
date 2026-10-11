import { CylinderGeometry, OctahedronGeometry, SphereGeometry, TorusGeometry } from 'three'
import { coloredMesh, groupOf, movedTo } from './accessoryGeometry'

const GOLD_COLOR = '#f2c54a'
const ORB_COLOR = '#d9262e'
const STEEL_COLOR = '#c9d1d8'
const WOOD_COLOR = '#6b4a2b'
const GUARD_BLUE_COLOR = '#1f3f8f'
const GUARD_YELLOW_COLOR = '#fecc02'
const PLUME_COLOR = '#f7f3ea'

export function sceptreObject() {
  const shaft = movedTo(new CylinderGeometry(0.02, 0.02, 1, 8), 0, 0.35, 0)
  const ring = movedTo(new TorusGeometry(0.05, 0.015, 6, 12), 0, 0.8, 0)
  const gold = coloredMesh([shaft, ring], GOLD_COLOR)
  const orb = coloredMesh([movedTo(new SphereGeometry(0.07, 10, 8), 0, 0.95, 0)], ORB_COLOR)
  return groupOf(gold, orb)
}

export function halberdObject() {
  const shaft = movedTo(new CylinderGeometry(0.02, 0.02, 1.1, 6), 0, 0.3, 0)
  const wood = coloredMesh([shaft], WOOD_COLOR)
  const spike = movedTo(new CylinderGeometry(0.002, 0.02, 0.18, 4), 0, 0.94, 0)
  const axeBlade = movedTo(new OctahedronGeometry(0.13), 0.1, 0.78, 0)
  axeBlade.scale(1, 1, 0.12)
  const steel = coloredMesh([spike, axeBlade], STEEL_COLOR)
  return groupOf(wood, steel)
}

export function guardHelmetObject() {
  const shako = movedTo(new CylinderGeometry(0.13, 0.15, 0.18, 12), 0, 0.09, 0)
  const brim = movedTo(new CylinderGeometry(0.17, 0.17, 0.012, 12), 0, 0.005, 0)
  const blue = coloredMesh([shako, brim], GUARD_BLUE_COLOR)
  const band = movedTo(new CylinderGeometry(0.155, 0.155, 0.04, 12), 0, 0.03, 0)
  const badge = movedTo(new SphereGeometry(0.03, 8, 6), 0, 0.1, 0.14)
  const yellowTrim = coloredMesh([band, badge], GUARD_YELLOW_COLOR)
  const plumeParts = [0, 1, 2].map((index) => {
    const feather = new SphereGeometry(0.05 - index * 0.008, 8, 6)
    feather.scale(0.8, 1.8, 0.8)
    return movedTo(feather, 0, 0.22 + index * 0.08, -index * 0.02)
  })
  const plume = coloredMesh(plumeParts, PLUME_COLOR)
  return groupOf(blue, yellowTrim, plume)
}
