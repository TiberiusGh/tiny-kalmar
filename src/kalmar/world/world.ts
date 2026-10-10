import { Color, Group, MathUtils, Mesh, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toonMaterial } from '../../render/toonMaterial'
import { createGrass } from '../../world/grass'
import { mergedMesh, withoutColors } from '../meshParts'
import { SEA_RADIUS } from '../projection'
import { withSurfaceMapping } from '../surfaceMapping'
import { placementMapping } from './globe'
import { pockets, type Pocket } from './layout'
import { pathGeometries } from './paths'
import { emptyPocketParts, type PocketParts } from './pocketKit'
import { foamGeometries, shallowGeometries } from './waterMeshes'

interface PocketChunk {
  mesh: Mesh
  direction: Vector3
  visibleAboveDot: number
}

const VIEW_HORIZON_RADIANS = 1.3
const CHUNK_MARGIN_RADIANS = 0.1
const FOAM_PULSE_SECONDS = 3
const FOAM_BRIGHT_COLOR = new Color('#f6fcf9')
const FOAM_DIM_COLOR = new Color('#c4ece3')

function builtParts(pocket: Pocket) {
  const parts = emptyPocketParts()
  withSurfaceMapping(placementMapping(pocket), () => pocket.kit.build(parts))
  return parts
}

function meshGeometries(parts: PocketParts) {
  const soups = [parts.structure, parts.details].filter((soup) => !soup.isEmpty())
  return [...soups.map((soup) => soup.toGeometry()), ...parts.trees.flatMap((tree) => [tree.trunk, ...tree.crowns])]
}

function chunkOf(name: string, parts: PocketParts): PocketChunk {
  const mesh = mergedMesh(`pocket-${name}`, meshGeometries(parts), true)
  mesh.geometry.computeBoundingSphere()
  const sphere = mesh.geometry.boundingSphere!
  const radius = sphere.radius / SEA_RADIUS + CHUNK_MARGIN_RADIANS
  return { mesh, direction: sphere.center.clone().normalize(), visibleAboveDot: Math.cos(Math.min(Math.PI, radius + VIEW_HORIZON_RADIANS)) }
}

function collisionOf(parts: PocketParts) {
  const walls = parts.structure.isEmpty() ? [] : [parts.structure.toCollisionGeometry()]
  return [...walls, ...withoutColors(parts.trees.map((tree) => tree.trunk))]
}

function foamMesh() {
  const mesh = new Mesh(mergeGeometries(foamGeometries()), toonMaterial({ color: FOAM_BRIGHT_COLOR.clone() }))
  mesh.name = 'foam'
  mesh.receiveShadow = true
  return mesh
}

export function createKalmarWorld() {
  const entries = Object.entries<Pocket>(pockets).map(([name, pocket]) => ({ name, parts: builtParts(pocket) }))
  const chunks = entries.map(({ name, parts }) => chunkOf(name, parts))
  const grass = createGrass({ roots: entries.flatMap(({ parts }) => parts.grassRoots) })
  const foam = foamMesh()
  const foamMaterial = foam.material as ReturnType<typeof toonMaterial>

  const group = new Group()
  group.name = 'kalmar-world'
  group.add(...chunks.map((chunk) => chunk.mesh), mergedMesh('paths', pathGeometries(), false), mergedMesh('shallows', shallowGeometries(), false), foam, grass.object)

  function pulseFoam(elapsedSeconds: number) {
    const pulse = (Math.sin((elapsedSeconds / FOAM_PULSE_SECONDS) * Math.PI * 2) + 1) / 2
    foamMaterial.color.lerpColors(FOAM_DIM_COLOR, FOAM_BRIGHT_COLOR, MathUtils.smoothstep(pulse, 0, 1))
  }

  function cullChunks(characterPosition: Vector3) {
    const characterDirection = characterPosition.clone().normalize()
    for (const chunk of chunks) chunk.mesh.visible = chunk.direction.dot(characterDirection) > chunk.visibleAboveDot
  }

  return {
    group,
    collisionGeometries: entries.flatMap(({ parts }) => collisionOf(parts)),
    footprints: entries.flatMap(({ parts }) => parts.footprints),
    update(frame: { elapsedSeconds: number; characterPosition: Vector3; characterSpeed: number }) {
      grass.update(frame)
      pulseFoam(frame.elapsedSeconds)
      cullChunks(frame.characterPosition)
    },
  }
}
