import { Vector3, type Mesh } from 'three'
import { mergedMesh, withoutColors } from '../meshParts'
import { SEA_RADIUS } from '../projection'
import { withSurfaceMapping } from '../surfaceMapping'
import { plotMapping } from './antipodeFrame'
import { farsidePlots, type FarsidePlot } from './layout'
import { pathGeometries } from './paths'
import { emptyPlotParts, type PlotParts } from './plotParts'

interface PlotChunk {
  mesh: Mesh
  direction: Vector3
  visibleAboveDot: number
}

const VIEW_HORIZON_RADIANS = 1.3
const CHUNK_MARGIN_RADIANS = 0.1

function builtParts(plot: FarsidePlot) {
  const parts = emptyPlotParts()
  withSurfaceMapping(plotMapping(plot), () => plot.kit.build(parts))
  return parts
}

function meshGeometries(parts: PlotParts) {
  const soups = [parts.structure, parts.details].filter((soup) => !soup.isEmpty())
  return [...soups.map((soup) => soup.toGeometry()), ...parts.trees.flatMap((tree) => [tree.trunk, ...tree.crowns])]
}

function chunkOf(name: string, parts: PlotParts): PlotChunk {
  const mesh = mergedMesh(`farside-${name}`, meshGeometries(parts), true)
  mesh.geometry.computeBoundingSphere()
  const sphere = mesh.geometry.boundingSphere!
  const radius = sphere.radius / SEA_RADIUS + CHUNK_MARGIN_RADIANS
  return { mesh, direction: sphere.center.clone().normalize(), visibleAboveDot: Math.cos(Math.min(Math.PI, radius + VIEW_HORIZON_RADIANS)) }
}

function collisionOf(parts: PlotParts) {
  const walls = parts.structure.isEmpty() ? [] : [parts.structure.toCollisionGeometry()]
  return [...walls, ...withoutColors(parts.trees.map((tree) => tree.trunk))]
}

export function createFarside() {
  const entries = Object.entries<FarsidePlot>(farsidePlots).map(([name, plot]) => ({ name, parts: builtParts(plot) }))
  const chunks = entries.map(({ name, parts }) => chunkOf(name, parts))
  const paths = mergedMesh('farside-paths', pathGeometries(), false)
  return {
    meshes: [...chunks.map((chunk) => chunk.mesh), paths],
    collisionGeometries: entries.flatMap(({ parts }) => collisionOf(parts)),
    footprints: entries.flatMap(({ parts }) => parts.footprints),
    grassRoots: entries.flatMap(({ parts }) => parts.grassRoots),
    update(characterPosition: Vector3) {
      const characterDirection = characterPosition.clone().normalize()
      for (const chunk of chunks) chunk.mesh.visible = chunk.direction.dot(characterDirection) > chunk.visibleAboveDot
    },
  }
}
