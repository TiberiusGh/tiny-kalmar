import { BoxGeometry, BufferGeometry, Color, CylinderGeometry, Euler, IcosahedronGeometry, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toonMaterial } from '../../../render/toonMaterial'
import { paintedGeometry } from '../../meshParts'

export type Triple = [number, number, number]

const BLOB_DETAIL = 1
const LIMB_SEGMENTS = 6
const DISC_SEGMENTS = 12

let sharedMaterial: ReturnType<typeof toonMaterial> | null = null

function creatureMaterial() {
  if (!sharedMaterial) sharedMaterial = toonMaterial({ vertexColors: true, variation: 'none' })
  return sharedMaterial
}

function placed(geometry: BufferGeometry, color: Color, scale: Triple, position: Triple, rotation: Triple) {
  const matrix = new Matrix4().compose(new Vector3(...position), new Quaternion().setFromEuler(new Euler(...rotation)), new Vector3(...scale))
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry
  nonIndexed.applyMatrix4(matrix)
  return paintedGeometry(nonIndexed, color)
}

export function blob(color: Color, radii: Triple, position: Triple, rotation: Triple = [0, 0, 0]) {
  return placed(new IcosahedronGeometry(1, BLOB_DETAIL), color, radii, position, rotation)
}

export function limb(color: Color, topRadius: number, bottomRadius: number, length: number, position: Triple = [0, 0, 0], rotation: Triple = [0, 0, 0]) {
  const geometry = new CylinderGeometry(topRadius, bottomRadius, length, LIMB_SEGMENTS)
  geometry.translate(0, -length / 2, 0)
  return placed(geometry, color, [1, 1, 1], position, rotation)
}

export function box(color: Color, halfSize: Triple, position: Triple, rotation: Triple = [0, 0, 0]) {
  return placed(new BoxGeometry(2, 2, 2), color, halfSize, position, rotation)
}

export function crossSectionDisc(color: Color, thickness: number, halfHeight: number, halfWidth: number, position: Triple) {
  const geometry = new CylinderGeometry(1, 1, 2, DISC_SEGMENTS)
  geometry.rotateZ(Math.PI / 2)
  return placed(geometry, color, [thickness, halfHeight, halfWidth], position, [0, 0, 0])
}

export function mergedPart(geometries: BufferGeometry[]) {
  return mergeGeometries(geometries)
}

export function partMesh(name: string, geometry: BufferGeometry) {
  const mesh = new Mesh(geometry, creatureMaterial())
  mesh.name = name
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

export function memoized<Result>(build: () => Result) {
  let cached: Result | null = null
  return () => {
    if (!cached) cached = build()
    return cached
  }
}
