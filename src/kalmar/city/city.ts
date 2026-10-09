import { Vector3, type Mesh } from 'three'
import { createSeededRandom, type SeededRandom } from '../../world/seededRandom'
import { TriangleSoup } from '../buildings/triangleSoup'
import { mergedMesh, withoutColors } from '../meshParts'
import { tangentFrameMapping, withSurfaceMapping } from '../surfaceMapping'
import { addPark, addSidewalkPad, addSquare } from './cityDecor'
import { addHouseBlock } from './cityHouses'
import { addChurch, addWaterTower, addWindmill } from './cityLandmarks'
import { cityBlocks, type CityBlock } from './cityLayout'
import type { CityChunkParts } from './cityParts'

interface CityChunk {
  mesh: Mesh
  direction: Vector3
  visibleAboveDot: number
}

const CELLS_PER_CHUNK_SIDE = 2
const BLOCK_SEED_STRIDE = 7919
const BLOCK_SEED_OFFSET = 1620
const VIEW_HORIZON_RADIANS = 1.45
const CHUNK_MARGIN_RADIANS = 0.15

function chunkKeyOf(block: CityBlock) {
  const { face, column, row } = block.cell
  return `${face}-${Math.floor(column / CELLS_PER_CHUNK_SIDE)}-${Math.floor(row / CELLS_PER_CHUNK_SIDE)}`
}

function emptyChunkParts(): CityChunkParts {
  return { structure: new TriangleSoup(), details: new TriangleSoup(), trees: [], footprints: [], grassRoots: [], blockCentres: [] }
}

function addBlockContent(parts: CityChunkParts, block: CityBlock, random: SeededRandom) {
  if (block.kind === 'houses') {
    addSidewalkPad(parts, block)
    return addHouseBlock(parts, block, random)
  }
  if (block.kind === 'park') return addPark(parts, block, random)
  if (block.kind === 'square') return addSquare(parts, block)
  if (block.kind === 'church') return addChurch(parts, block, random)
  if (block.kind === 'waterTower') return addWaterTower(parts, block)
  addWindmill(parts, block)
}

function addBlock(parts: CityChunkParts, block: CityBlock) {
  const random = createSeededRandom(block.cell.index * BLOCK_SEED_STRIDE + BLOCK_SEED_OFFSET)
  withSurfaceMapping(tangentFrameMapping(block.cell.axes), () => addBlockContent(parts, block, random))
  parts.blockCentres.push(block.cell.centre)
}

function partsByChunk() {
  const chunkParts = new Map<string, CityChunkParts>()
  for (const block of cityBlocks) {
    const key = chunkKeyOf(block)
    const parts = chunkParts.get(key) ?? emptyChunkParts()
    chunkParts.set(key, parts)
    addBlock(parts, block)
  }
  return chunkParts
}

function meshGeometries(parts: CityChunkParts) {
  const soups = [parts.structure, parts.details].filter((soup) => !soup.isEmpty())
  return [...soups.map((soup) => soup.toGeometry()), ...parts.trees.flatMap((tree) => [tree.trunk, ...tree.crowns])]
}

function chunkOf(key: string, parts: CityChunkParts): CityChunk {
  const direction = parts.blockCentres.reduce((sum, centre) => sum.add(centre), new Vector3()).normalize()
  const radius = Math.max(...parts.blockCentres.map((centre) => centre.angleTo(direction))) + CHUNK_MARGIN_RADIANS
  return {
    mesh: mergedMesh(`kalmar-city-${key}`, meshGeometries(parts), true),
    direction,
    visibleAboveDot: Math.cos(Math.min(Math.PI, radius + VIEW_HORIZON_RADIANS)),
  }
}

function collisionOf(parts: CityChunkParts) {
  const walls = parts.structure.isEmpty() ? [] : [parts.structure.toCollisionGeometry()]
  return [...walls, ...withoutColors(parts.trees.map((tree) => tree.trunk))]
}

export function createCity() {
  const chunkParts = partsByChunk()
  const chunks = [...chunkParts].map(([key, parts]) => chunkOf(key, parts))
  const allParts = [...chunkParts.values()]
  return {
    meshes: chunks.map((chunk) => chunk.mesh),
    collisionGeometries: allParts.flatMap(collisionOf),
    footprints: allParts.flatMap((parts) => parts.footprints),
    grassRoots: allParts.flatMap((parts) => parts.grassRoots),
    update(characterPosition: Vector3) {
      const characterDirection = characterPosition.clone().normalize()
      for (const chunk of chunks) chunk.mesh.visible = chunk.direction.dot(characterDirection) > chunk.visibleAboveDot
    },
  }
}
