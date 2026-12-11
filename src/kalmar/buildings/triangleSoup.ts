import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import { captureSolidTriangle } from '../world/sceneEntities'

const MINIMUM_DOUBLE_AREA_SQUARED = 1e-12
const MAXIMUM_EDGE_LENGTH = 2

export class TriangleSoup {
  private readonly positions: number[] = []
  private readonly colors: number[] = []

  constructor(private readonly isSolidMatter = false) {}

  addTriangle(a: Vector3, b: Vector3, c: Vector3, color: Color) {
    const edges = [
      { from: a, to: b, opposite: c },
      { from: b, to: c, opposite: a },
      { from: c, to: a, opposite: b },
    ]
    const longest = edges.reduce((best, edge) => (edge.from.distanceTo(edge.to) > best.from.distanceTo(best.to) ? edge : best))
    if (longest.from.distanceTo(longest.to) > MAXIMUM_EDGE_LENGTH) return this.addSplitTriangle(longest, color)
    this.addFlatTriangle(a, b, c, color)
  }

  private addSplitTriangle(longest: { from: Vector3; to: Vector3; opposite: Vector3 }, color: Color) {
    const { from, to, opposite } = longest
    const middle = from
      .clone()
      .add(to)
      .multiplyScalar(0.5)
      .setLength((from.length() + to.length()) / 2)
    this.addTriangle(from, middle, opposite, color)
    this.addTriangle(middle, to, opposite, color)
  }

  private addFlatTriangle(a: Vector3, b: Vector3, c: Vector3, color: Color) {
    const doubleAreaSquared = b.clone().sub(a).cross(c.clone().sub(a)).lengthSq()
    if (doubleAreaSquared < MINIMUM_DOUBLE_AREA_SQUARED) return
    if (this.isSolidMatter) captureSolidTriangle(a, b, c)
    for (const corner of [a, b, c]) {
      this.positions.push(corner.x, corner.y, corner.z)
      this.colors.push(color.r, color.g, color.b)
    }
  }

  addQuad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, color: Color) {
    this.addTriangle(a, b, c, color)
    this.addTriangle(a, c, d, color)
  }

  addOutwardTriangle(a: Vector3, b: Vector3, c: Vector3, color: Color) {
    const normal = b.clone().sub(a).cross(c.clone().sub(a))
    if (normal.dot(a) < 0) return this.addTriangle(a, c, b, color)
    this.addTriangle(a, b, c, color)
  }

  addFacingTriangle(a: Vector3, b: Vector3, c: Vector3, facing: Vector3, color: Color) {
    const normal = b.clone().sub(a).cross(c.clone().sub(a))
    if (normal.dot(facing) < 0) return this.addTriangle(a, c, b, color)
    this.addTriangle(a, b, c, color)
  }

  addInwardTriangle(a: Vector3, b: Vector3, c: Vector3, color: Color) {
    this.addOutwardTriangle(a, c, b, color)
  }

  isEmpty() {
    return this.positions.length === 0
  }

  toGeometry() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    geometry.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    geometry.computeVertexNormals()
    return geometry
  }

  toCollisionGeometry() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    return geometry
  }
}
