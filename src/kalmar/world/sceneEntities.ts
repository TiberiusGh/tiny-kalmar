import type { Vector3 } from 'three'

export interface SceneEntity {
  kind: string
  positions: number[]
}

let activeCollector: SceneEntity[] | null = null
let activeEntity: SceneEntity | null = null

export function withSceneEntities<Result>(collector: SceneEntity[], build: () => Result): Result {
  const previousCollector = activeCollector
  activeCollector = collector
  try {
    return build()
  } finally {
    activeCollector = previousCollector
  }
}

export function asEntity<Result>(kind: string, build: () => Result): Result {
  if (!activeCollector || activeEntity) return build()
  const collector = activeCollector
  const entity: SceneEntity = { kind, positions: [] }
  activeEntity = entity
  try {
    return build()
  } finally {
    activeEntity = null
    if (entity.positions.length > 0) collector.push(entity)
  }
}

export function captureSolidTriangle(a: Vector3, b: Vector3, c: Vector3) {
  if (!activeEntity) return
  activeEntity.positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
}
