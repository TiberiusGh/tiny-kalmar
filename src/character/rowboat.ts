import { Color, CylinderGeometry, Group, Mesh, BoxGeometry, Vector3, type BufferGeometry } from 'three'
import { mergedMesh } from '../kalmar/meshParts'
import { TriangleSoup } from '../kalmar/buildings/triangleSoup'
import { addBoatHull, BOAT_BENCH_FRACTIONS, HULL_FREEBOARD } from '../kalmar/world/furnitureWater'
import { SEA_RADIUS } from '../kalmar/projection'
import { tangentFrameMapping, withSurfaceMapping } from '../kalmar/surfaceMapping'
import { toonMaterial } from '../render/toonMaterial'
import { rowStrokeAt } from './rowStroke'

export const ROWBOAT_LENGTH = 2.2
export const ROWER_SEAT_ALONG = ROWBOAT_LENGTH * BOAT_BENCH_FRACTIONS[0]
const HULL_COLOR = new Color('#2f6f9f')
const OAR_COLOR = '#c9a56a'
const BLADE_COLOR = '#f7f4ea'
const POLE_AXES = { up: new Vector3(0, 1, 0), east: new Vector3(1, 0, 0), north: new Vector3(0, 0, -1) }
const OARLOCK_ALONG = ROWER_SEAT_ALONG - 0.3
const OARLOCK_HEIGHT = HULL_FREEBOARD + 0.04
const OARLOCK_OFFSET = ROWBOAT_LENGTH / 2.6 / 2 + 0.03
const INBOARD_LENGTH = 0.5
const OUTBOARD_LENGTH = 1.15
const SWING_RADIANS = 0.4
const BLADE_DOWN_PITCH = Math.asin(OARLOCK_HEIGHT / OUTBOARD_LENGTH)
const BLADE_UP_PITCH = -0.05
const BOB_HEIGHT = 0.025
const BOB_HERTZ = 0.33
const ROLL_RADIANS = 0.03
const ROLL_HERTZ = 0.25

let sharedHullGeometry: BufferGeometry | null = null

function hullGeometry() {
  if (sharedHullGeometry) return sharedHullGeometry
  const soup = new TriangleSoup()
  withSurfaceMapping(tangentFrameMapping(POLE_AXES), () => addBoatHull(soup, [0, 0], 0, ROWBOAT_LENGTH, HULL_COLOR))
  sharedHullGeometry = soup.toGeometry()
  return sharedHullGeometry
}

function hullMesh() {
  const hull = mergedMesh('rowboat-hull', [hullGeometry()], true)
  hull.position.y = -SEA_RADIUS
  return hull
}

function oarMesh() {
  const oar = new Group()
  const shaftLength = INBOARD_LENGTH + OUTBOARD_LENGTH
  const shaft = new Mesh(new CylinderGeometry(0.022, 0.022, shaftLength, 6), toonMaterial({ color: OAR_COLOR, variation: 'none' }))
  shaft.rotation.x = Math.PI / 2
  shaft.position.z = (OUTBOARD_LENGTH - INBOARD_LENGTH) / 2
  const blade = new Mesh(new BoxGeometry(0.1, 0.02, 0.38), toonMaterial({ color: BLADE_COLOR, variation: 'none' }))
  blade.position.z = OUTBOARD_LENGTH - 0.19
  oar.add(shaft, blade)
  oar.traverse((part) => (part.castShadow = true))
  return oar
}

function oarSide(sideSign: number) {
  const swivel = new Group()
  const pitch = new Group()
  pitch.add(oarMesh())
  swivel.add(pitch)
  swivel.position.set(OARLOCK_ALONG, OARLOCK_HEIGHT, sideSign * OARLOCK_OFFSET)
  const baseYaw = sideSign > 0 ? 0 : Math.PI
  const swingSign = sideSign > 0 ? -1 : 1
  return {
    object: swivel,
    pose(swing: number, pitchRadians: number) {
      swivel.rotation.y = baseYaw + swingSign * swing
      pitch.rotation.x = pitchRadians
    },
  }
}

export function createRowboat() {
  const object = new Group()
  object.name = 'rowboat'
  const bobbing = new Group()
  const oars = [oarSide(1), oarSide(-1)]
  bobbing.add(hullMesh(), ...oars.map((oar) => oar.object))
  object.add(bobbing)
  function pose(elapsedSeconds: number) {
    const stroke = rowStrokeAt(elapsedSeconds)
    const swing = (stroke.pull * 2 - 1) * SWING_RADIANS
    const pitch = BLADE_UP_PITCH + (BLADE_DOWN_PITCH - BLADE_UP_PITCH) * stroke.bladeDip
    oars.forEach((oar) => oar.pose(swing, pitch))
    bobbing.position.y = Math.sin(elapsedSeconds * Math.PI * 2 * BOB_HERTZ) * BOB_HEIGHT
    bobbing.rotation.x = Math.sin(elapsedSeconds * Math.PI * 2 * ROLL_HERTZ) * ROLL_RADIANS
  }

  pose(0)
  return { object, pose }
}
