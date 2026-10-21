import { LAND_TOP_RADIUS } from '../kalmar/projection'
import { BufferAttribute, Color, Mesh, Vector3, type Object3D } from 'three'

export const LAMP_LIGHT_COUNT = 12
const LAMP_GLASS_COLOR = new Color('#ffe9a8')
const COLOR_TOLERANCE = 0.02
const CLUSTER_MERGE_DISTANCE = 0.6
const LOWEST_LANTERN_HEIGHT = 0.8
const UNUSED_LAMP_POSITION = new Vector3(0, 0, 0)

export const lampLightPositionsUniform = {
  value: Array.from({ length: LAMP_LIGHT_COUNT }, () => UNUSED_LAMP_POSITION.clone()),
}

function isLampGlass(colors: BufferAttribute, index: number) {
  return (
    Math.abs(colors.getX(index) - LAMP_GLASS_COLOR.r) < COLOR_TOLERANCE &&
    Math.abs(colors.getY(index) - LAMP_GLASS_COLOR.g) < COLOR_TOLERANCE &&
    Math.abs(colors.getZ(index) - LAMP_GLASS_COLOR.b) < COLOR_TOLERANCE
  )
}

function lampGlassVertices(mesh: Mesh) {
  const colors = mesh.geometry.getAttribute('color')
  const positions = mesh.geometry.getAttribute('position')
  if (!(colors instanceof BufferAttribute) || !(positions instanceof BufferAttribute)) return []
  const vertices: Vector3[] = []
  for (let index = 0; index < colors.count; index += 1) {
    if (isLampGlass(colors, index)) vertices.push(new Vector3().fromBufferAttribute(positions, index).applyMatrix4(mesh.matrixWorld))
  }
  return vertices
}

export function clusterCentres(points: Vector3[], mergeDistance = CLUSTER_MERGE_DISTANCE) {
  const clusters: { centre: Vector3; sum: Vector3; count: number }[] = []
  for (const point of points) {
    const cluster = clusters.find((candidate) => candidate.centre.distanceTo(point) < mergeDistance)
    if (!cluster) {
      clusters.push({ centre: point.clone(), sum: point.clone(), count: 1 })
      continue
    }
    cluster.sum.add(point)
    cluster.count += 1
    cluster.centre.copy(cluster.sum).divideScalar(cluster.count)
  }
  return clusters.map((cluster) => cluster.centre)
}

export function findLampPositions(root: Object3D) {
  root.updateMatrixWorld(true)
  const vertices: Vector3[] = []
  root.traverse((object) => {
    if (object instanceof Mesh && !('isInstancedMesh' in object)) vertices.push(...lampGlassVertices(object))
  })
  return clusterCentres(vertices).filter(isAtLanternHeight)
}

function isAtLanternHeight(position: Vector3) {
  return position.length() - LAND_TOP_RADIUS >= LOWEST_LANTERN_HEIGHT
}

export function nearestLamps(lampPositions: Vector3[], playerPosition: Vector3, count = LAMP_LIGHT_COUNT) {
  return [...lampPositions]
    .sort((first, second) => first.distanceToSquared(playerPosition) - second.distanceToSquared(playerPosition))
    .slice(0, count)
}

export function createLampLights(lampPositions: Vector3[]) {
  function update(playerPosition: Vector3) {
    const nearest = nearestLamps(lampPositions, playerPosition)
    lampLightPositionsUniform.value.forEach((slot, index) => slot.copy(nearest[index] ?? UNUSED_LAMP_POSITION))
  }

  return { update }
}
