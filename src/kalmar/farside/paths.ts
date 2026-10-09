import { BufferGeometry, CatmullRomCurve3, Color, Float32BufferAttribute, Vector3 } from 'three'
import { LAND_TOP_RADIUS, SEA_RADIUS, localToDirection } from '../projection'
import { antipodeDirection, plotMapping } from './antipodeFrame'
import { farsidePaths, farsidePlots, type PathWaypoint } from './layout'
import { kalmarWorld } from '../worldData'

const PATH_SPACING_UNITS = 0.9
const EDGE_WIDTH_UNITS = 0.2
const EDGE_LIFT = 0.065
const SURFACE_LIFT = 0.07
const EDGE_COLOR = new Color('#cdbf9d')
const SURFACE_COLOR = new Color('#eee4cb')

function townBridgeLanding(name: string) {
  const bridge = kalmarWorld.roads.find((road) => road.bridge && road.name === name)
  if (!bridge) throw new Error(`Kalmar world has no bridge named ${name}`)
  const ends = [bridge.points[0], bridge.points[bridge.points.length - 1]].map((point) => localToDirection(point))
  return ends.reduce((farthest, end) => (end.y < farthest.y ? end : farthest))
}

function waypointDirection(waypoint: PathWaypoint) {
  if (Array.isArray(waypoint)) return antipodeDirection(waypoint)
  if ('townBridge' in waypoint) return townBridgeLanding(waypoint.townBridge)
  return plotMapping(farsidePlots[waypoint.plot]).directionAt(waypoint.point)
}

function sampledDirections(waypoints: PathWaypoint[]) {
  const controls = waypoints.map((waypoint) => waypointDirection(waypoint).multiplyScalar(SEA_RADIUS))
  const curve = new CatmullRomCurve3(controls, false, 'centripetal')
  const count = Math.max(2, Math.ceil(curve.getLength() / PATH_SPACING_UNITS) + 1)
  return curve.getSpacedPoints(count - 1).map((point) => point.normalize())
}

function forwardAt(directions: Vector3[], index: number) {
  const before = directions[Math.max(0, index - 1)]
  const after = directions[Math.min(directions.length - 1, index + 1)]
  const forward = after.clone().sub(before)
  return forward.addScaledVector(directions[index], -forward.dot(directions[index])).normalize()
}

function ribbonGeometry(directions: Vector3[], halfWidth: number, lift: number, color: Color) {
  const radius = LAND_TOP_RADIUS + lift
  const edges = directions.map((direction, index) => {
    const side = new Vector3().crossVectors(direction, forwardAt(directions, index))
    const offset = (sign: number) => direction.clone().addScaledVector(side, (sign * halfWidth) / SEA_RADIUS).normalize().multiplyScalar(radius)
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
  const sampledPaths = farsidePaths.map((path) => ({ halfWidth: path.halfWidth, directions: sampledDirections(path.waypoints) }))
  return [
    ...sampledPaths.map((path) => ribbonGeometry(path.directions, path.halfWidth + EDGE_WIDTH_UNITS, EDGE_LIFT, EDGE_COLOR)),
    ...sampledPaths.map((path) => ribbonGeometry(path.directions, path.halfWidth, SURFACE_LIFT, SURFACE_COLOR)),
  ]
}
