import { Box3, BufferGeometry, Float32BufferAttribute, Matrix4, Mesh, SkinnedMesh, Vector3, type Object3D } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import type { SceneEntity } from '../../src/kalmar/world/sceneEntities'

export interface EntityShape {
  kind: string
  bounds: Box3
  bvh: MeshBVH
}

const IDENTITY = new Matrix4()
const GROUND_CONTACT_HEIGHT = 0.03

export function entityShape(entity: SceneEntity): EntityShape {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(entity.positions, 3))
  geometry.computeBoundingBox()
  return { kind: entity.kind, bounds: geometry.boundingBox!.clone(), bvh: new MeshBVH(geometry) }
}

function worldVertex(mesh: Mesh, vertexIndex: number) {
  const vertex = new Vector3().fromBufferAttribute(mesh.geometry.getAttribute('position'), vertexIndex)
  if (mesh instanceof SkinnedMesh) mesh.applyBoneTransform(vertexIndex, vertex)
  return vertex.applyMatrix4(mesh.matrixWorld)
}

function meshTriangles(mesh: Mesh) {
  const index = mesh.geometry.index
  const vertexCount = index ? index.count : mesh.geometry.getAttribute('position').count
  const positions: number[] = []
  for (let corner = 0; corner < vertexCount; corner++) positions.push(...worldVertex(mesh, index ? index.getX(corner) : corner).toArray())
  return positions
}

function isGroundContact(positions: number[], corner: number, root: Object3D) {
  const up = root.position.clone().normalize()
  const groundHeight = root.position.length()
  for (let offset = 0; offset < 9; offset += 3) {
    const height = new Vector3().fromArray(positions, corner + offset).dot(up) - groundHeight
    if (height > GROUND_CONTACT_HEIGHT) return false
  }
  return true
}

function withoutGroundContact(positions: number[], root: Object3D) {
  const kept: number[] = []
  for (let corner = 0; corner < positions.length; corner += 9) {
    if (!isGroundContact(positions, corner, root)) kept.push(...positions.slice(corner, corner + 9))
  }
  return kept
}

export function posedBody(root: Object3D) {
  root.updateMatrixWorld(true)
  const allPositions: number[] = []
  root.traverse((object) => {
    if (object instanceof Mesh && object.visible) allPositions.push(...meshTriangles(object))
  })
  const positions = withoutGroundContact(allPositions, root)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.computeBoundingBox()
  return geometry
}

export function entitiesCutBy(body: BufferGeometry, entities: EntityShape[]) {
  return entities.filter((entity) => entity.bounds.intersectsBox(body.boundingBox!) && entity.bvh.intersectsGeometry(body, IDENTITY))
}
