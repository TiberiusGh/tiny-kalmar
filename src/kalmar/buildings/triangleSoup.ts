import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'

const MINIMUM_DOUBLE_AREA_SQUARED = 1e-12

export class TriangleSoup {
  private readonly positions: number[] = []
  private readonly colors: number[] = []

  addTriangle(a: Vector3, b: Vector3, c: Vector3, color: Color) {
    const doubleAreaSquared = b.clone().sub(a).cross(c.clone().sub(a)).lengthSq()
    if (doubleAreaSquared < MINIMUM_DOUBLE_AREA_SQUARED) return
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

  addInwardTriangle(a: Vector3, b: Vector3, c: Vector3, color: Color) {
    this.addOutwardTriangle(a, c, b, color)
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
