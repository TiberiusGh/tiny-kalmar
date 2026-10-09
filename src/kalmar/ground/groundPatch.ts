import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import { paintedGeometry } from '../meshParts'
import { terrainRadiusAt } from './terrain'

export function groundPatchGeometry(options: {
  directionAt: (acrossFraction: number, alongFraction: number) => Vector3
  acrossSteps: number
  alongSteps: number
  lift: number
  color: Color
}) {
  const { directionAt, acrossSteps, alongSteps, lift, color } = options
  const columnCount = acrossSteps + 1
  const points: Vector3[] = []
  for (let along = 0; along <= alongSteps; along++) {
    for (let across = 0; across <= acrossSteps; across++) {
      const direction = directionAt(across / acrossSteps, along / alongSteps)
      points.push(direction.clone().multiplyScalar(terrainRadiusAt(direction) + lift))
    }
  }

  const triangles: number[] = []
  for (let along = 0; along < alongSteps; along++) {
    for (let across = 0; across < acrossSteps; across++) {
      const first = along * columnCount + across
      const second = first + 1
      const third = first + columnCount
      const fourth = third + 1
      triangles.push(first, second, fourth, first, fourth, third)
    }
  }

  const firstNormal = new Vector3().crossVectors(points[triangles[1]].clone().sub(points[triangles[0]]), points[triangles[2]].clone().sub(points[triangles[0]]))
  const facesOutward = firstNormal.dot(points[triangles[0]]) > 0
  const positions: number[] = []
  for (let triangleStart = 0; triangleStart < triangles.length; triangleStart += 3) {
    const corners = triangles.slice(triangleStart, triangleStart + 3)
    const orderedCorners = facesOutward ? corners : [corners[0], corners[2], corners[1]]
    for (const corner of orderedCorners) positions.push(points[corner].x, points[corner].y, points[corner].z)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeVertexNormals()
  return paintedGeometry(geometry, color)
}
