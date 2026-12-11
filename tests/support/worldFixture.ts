import type { BufferGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createKalmarPlanet } from '../../src/kalmar/kalmarPlanet'
import { placementAxes, unitsInFrame } from '../../src/kalmar/world/globe'
import { pockets, type Pocket, type PocketId } from '../../src/kalmar/world/layout'
import type { PocketParts } from '../../src/kalmar/world/pocketKit'
import { builtParts } from '../../src/kalmar/world/world'
import { waterSurfaceGeometries } from '../../src/kalmar/world/waterMeshes'
import { meadowTreeGeometries } from '../../src/kalmar/world/meadow'
import { pathGeometries } from '../../src/kalmar/world/paths'
import { createCollider } from '../../src/physics/collider'
import { withoutColors } from '../../src/kalmar/meshParts'

export interface BuiltPocket {
  id: PocketId
  pocket: Pocket
  parts: PocketParts
  structure: BufferGeometry | null
  details: BufferGeometry | null
  trees: { trunk: BufferGeometry; crowns: BufferGeometry[] }[]
}

function onlyPocketFilter() {
  return (
    process.env.POCKET?.split(',')
      .map((name) => name.trim())
      .filter(Boolean) ?? []
  )
}

function solidGeometry(parts: PocketParts) {
  const geometries = [parts.structure, parts.painted].filter((soup) => !soup.isEmpty()).map((soup) => soup.toGeometry())
  if (geometries.length === 0) return null
  return mergeGeometries(geometries)
}

function buildPocket(id: PocketId): BuiltPocket {
  const pocket: Pocket = pockets[id]
  const parts = builtParts(pocket)
  return {
    id,
    pocket,
    parts,
    structure: solidGeometry(parts),
    details: parts.details.isEmpty() ? null : parts.details.toGeometry(),
    trees: parts.trees,
  }
}

function buildWorld() {
  const planet = createKalmarPlanet()
  const builtPockets = (Object.keys(pockets) as PocketId[]).map(buildPocket)
  const meadowTrees = meadowTreeGeometries()
  const structureGeometries = builtPockets.flatMap((built) => (built.structure ? [built.structure] : []))
  const trunkGeometries = [...builtPockets.flatMap((built) => built.trees.map((tree) => tree.trunk)), ...meadowTrees.map((tree) => tree.trunk)]
  const decalGeometries = builtPockets.flatMap((built) => (built.details ? [built.details] : []))
  const collider = createCollider([
    planet.collisionGeometry,
    ...withoutColors([...structureGeometries, ...decalGeometries, ...pathGeometries(), ...trunkGeometries]),
  ])
  const groundCollider = createCollider([planet.collisionGeometry])
  const waterCollider = createCollider(waterSurfaceGeometries())
  return { planet, builtPockets, meadowTrees, collider, groundCollider, waterCollider }
}

let cachedWorld: ReturnType<typeof buildWorld> | null = null

export function testWorld() {
  if (!cachedWorld) cachedWorld = buildWorld()
  return cachedWorld
}

export function pocketsUnderTest() {
  const only = onlyPocketFilter()
  return testWorld().builtPockets.filter((built) => only.length === 0 || only.includes(built.id))
}

export function localPoint(pocket: Pocket, direction: Vector3) {
  return unitsInFrame(placementAxes(pocket), direction).map((value) => Number(value.toFixed(1)))
}

export function failureReport(title: string, failures: string[], limit = 25) {
  if (failures.length === 0) return ''
  const shown = failures.slice(0, limit).map((failure) => `  - ${failure}`)
  const more = failures.length > limit ? [`  … and ${failures.length - limit} more`] : []
  return [`${title}: ${failures.length}`, ...shown, ...more].join('\n')
}
