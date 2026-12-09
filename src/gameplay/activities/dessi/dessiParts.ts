import { BoxGeometry, Color, CylinderGeometry, ExtrudeGeometry, Matrix4, Quaternion, Shape, TorusGeometry, Vector3, type BufferGeometry } from 'three'
import { paintedGeometry } from '../../../kalmar/meshParts'

export function boxPart(center: [number, number, number], size: [number, number, number], color: Color) {
  const geometry = new BoxGeometry(...size).translate(...center)
  return paintedGeometry(geometry.toNonIndexed(), color)
}

export function barPart(from: Vector3, to: Vector3, thickness: number, color: Color) {
  const length = from.distanceTo(to)
  const geometry = new BoxGeometry(thickness, thickness, length)
  const rotation = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), to.clone().sub(from).normalize())
  const placement = new Matrix4().compose(from.clone().add(to).multiplyScalar(0.5), rotation, new Vector3(1, 1, 1))
  return paintedGeometry(geometry.applyMatrix4(placement).toNonIndexed(), color)
}

export function cylinderPart(center: [number, number, number], radius: number, height: number, color: Color) {
  const geometry = new CylinderGeometry(radius, radius, height, 8).translate(...center)
  return paintedGeometry(geometry.toNonIndexed(), color)
}

export function wheelPart(center: [number, number, number], radius: number, color: Color) {
  const geometry = new TorusGeometry(radius, radius * 0.16, 4, 10).rotateY(Math.PI / 2).translate(...center)
  return paintedGeometry(geometry.toNonIndexed(), color)
}

export function hullPart(outline: [number, number][], bottom: number, top: number, zOffset: number, color: Color) {
  const shape = new Shape()
  outline.forEach(([along, across], index) => (index === 0 ? shape.moveTo(along, across) : shape.lineTo(along, across)))
  const geometry: BufferGeometry = new ExtrudeGeometry(shape, { depth: top - bottom, bevelEnabled: false })
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, bottom, zOffset)
  const flat = geometry.index ? geometry.toNonIndexed() : geometry
  return paintedGeometry(flat, color)
}
