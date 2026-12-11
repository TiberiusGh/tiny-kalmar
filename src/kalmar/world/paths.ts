import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import { LAND_TOP_RADIUS, SEA_RADIUS } from '../projection'
import { pathRoutes } from './pathRoutes'
import { terrainRadiusAt } from './terrain'

const EDGE_WIDTH_UNITS = 0.2
const EDGE_LIFT = 0.025
const SURFACE_LIFT = 0.03
const EDGE_COLOR = new Color('#cdbf9d')
const SURFACE_COLOR = new Color('#eee4cb')

function forwardAt(directions: Vector3[], index: number) {
  const before = directions[Math.max(0, index - 1)]
  const after = directions[Math.min(directions.length - 1, index + 1)]
  const forward = after.clone().sub(before)
  return forward.addScaledVector(directions[index], -forward.dot(directions[index])).normalize()
}

function groundRadiusAt(direction: Vector3) {
  return Math.max(LAND_TOP_RADIUS, terrainRadiusAt(direction))
}

function ribbonGeometry(directions: Vector3[], halfWidth: number, lift: number, color: Color) {
  const edges = directions.map((direction, index) => {
    const side = new Vector3().crossVectors(direction, forwardAt(directions, index))
    const offset = (sign: number) => {
      const edgeDirection = direction
        .clone()
        .addScaledVector(side, (sign * halfWidth) / SEA_RADIUS)
        .normalize()
      return edgeDirection.multiplyScalar(groundRadiusAt(edgeDirection) + lift)
    }
    return { left: offset(1), right: offset(-1) }
  })
  const positions: number[] = []
  for (let index = 0; index < edges.length - 1; index++) {
    const [current, next] = [edges[index], edges[index + 1]]
    for (const corner of [current.right, next.right, next.left, current.right, next.left, current.left]) positions.push(corner.x, corner.y, corner.z)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(Array.from({ length: positions.length / 3 }, () => color.toArray()).flat(), 3))
  geometry.computeVertexNormals()
  return geometry
}

export function pathGeometries() {
  return [
    ...pathRoutes.map((route) => ribbonGeometry(route.directions, route.halfWidth + EDGE_WIDTH_UNITS, EDGE_LIFT, EDGE_COLOR)),
    ...pathRoutes.map((route) => ribbonGeometry(route.directions, route.halfWidth, SURFACE_LIFT, SURFACE_COLOR)),
  ]
}
