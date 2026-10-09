import { BoxGeometry, Color, CylinderGeometry, type BufferGeometry, type Vector3 } from 'three'
import { surfaceFrame } from '../../world/landSurface'
import { paintedGeometry, pick } from '../meshParts'
import { tangentFrameAt } from './tangentFrame'
import { terrainRadiusAt } from './terrain'

const WALL_COLORS = [new Color('#8b2f23'), new Color('#9a3b2b'), new Color('#7c2b22')]
const TRIM_COLOR = new Color('#f4efe3')
const ROOF_COLOR = new Color('#3b3741')
const DOOR_COLOR = new Color('#4a2f22')
const GLASS_COLOR = new Color('#bfe3f0')
const CHIMNEY_COLOR = new Color('#6e231a')
const WALL = { width: 2.6, height: 1.5, depth: 2 }
const FOUNDATION_DEPTH = 0.25
const TRIM_THICKNESS = 0.16
const ROOF_OVERHANG = { along: 0.4, across: 0.5 }
const ROOF_FLATTENING = 0.5

export interface Cottage {
  direction: Vector3
  yaw: number
}

function unpainted(geometry: BufferGeometry) {
  const nonIndexed = geometry.toNonIndexed()
  nonIndexed.deleteAttribute('uv')
  return nonIndexed
}

function box(size: [number, number, number], center: [number, number, number]) {
  return unpainted(new BoxGeometry(...size).translate(...center))
}

function roofGeometry() {
  const acrossWidth = WALL.depth + ROOF_OVERHANG.across
  const radius = acrossWidth / Math.sqrt(3)
  const prism = new CylinderGeometry(radius, radius, WALL.width + ROOF_OVERHANG.along, 3).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2)
  prism.scale(1, ROOF_FLATTENING, 1).translate(0, WALL.height + (radius / 2) * ROOF_FLATTENING, 0)
  const flatShaded = unpainted(prism)
  flatShaded.computeVertexNormals()
  return flatShaded
}

function cornerTrims() {
  return [-1, 1].flatMap((sideAlong) =>
    [-1, 1].map((sideAcross) =>
      box([TRIM_THICKNESS, WALL.height, TRIM_THICKNESS], [sideAlong * WALL.width / 2, WALL.height / 2, sideAcross * WALL.depth / 2]),
    ),
  )
}

function frontDetails() {
  const frontZ = WALL.depth / 2
  const doorFrame = paintedGeometry(box([0.7, 1.1, 0.06], [0, 0.55, frontZ + 0.01]), TRIM_COLOR)
  const door = paintedGeometry(box([0.5, 0.98, 0.06], [0, 0.49, frontZ + 0.04]), DOOR_COLOR)
  const windows = [-0.85, 0.85].flatMap((windowEast) => [
    paintedGeometry(box([0.5, 0.5, 0.06], [windowEast, 0.95, frontZ + 0.01]), TRIM_COLOR),
    paintedGeometry(box([0.36, 0.36, 0.06], [windowEast, 0.95, frontZ + 0.04]), GLASS_COLOR),
  ])
  return [doorFrame, door, ...windows]
}

function sideWindows() {
  return [-1, 1].map((side) => paintedGeometry(box([0.06, 0.4, 0.4], [side * (WALL.width / 2 + 0.01), 0.95, 0]), GLASS_COLOR))
}

export function cottageGeometries(cottage: Cottage, seed: number) {
  const frame = tangentFrameAt(cottage.direction, cottage.yaw)
  const placement = surfaceFrame(frame.up.clone().multiplyScalar(terrainRadiusAt(frame.up)), frame.up, frame.north)
  const wallColor = pick(WALL_COLORS, seed * 2.3)
  const body = box([WALL.width, WALL.height + FOUNDATION_DEPTH, WALL.depth], [0, (WALL.height - FOUNDATION_DEPTH) / 2, 0])
  const roof = roofGeometry()
  const chimney = box([0.32, 1.1, 0.32], [0.7, WALL.height + 0.9, -0.1])
  const solid = [body.clone(), roof.clone()].map((part) => part.applyMatrix4(placement))
  const visible = [
    paintedGeometry(body, wallColor),
    paintedGeometry(roof, ROOF_COLOR),
    paintedGeometry(chimney, CHIMNEY_COLOR),
    ...cornerTrims().map((trim) => paintedGeometry(trim, TRIM_COLOR)),
    ...frontDetails(),
    ...sideWindows(),
  ].map((part) => part.applyMatrix4(placement))
  return { visible, solid }
}
