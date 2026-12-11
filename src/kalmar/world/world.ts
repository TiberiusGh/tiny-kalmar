import { Box3, Color, DoubleSide, Group, MathUtils, Mesh, Sphere, Vector3, type BufferAttribute, type BufferGeometry, type Texture } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toonMaterial } from '../../render/toonMaterial'
import { createGrass } from '../../world/grass'
import { mergedMesh, withoutColors } from '../meshParts'
import { withSceneEntities } from './sceneEntities'
import { withPavedAreas } from './pavedAreas'
import { withSignsOfLife } from './signsOfLife'
import { wavingFlagMaterial } from '../../render/flagWave'
import { keepPlayerInSight, setFoliageTime, swayingFoliageMaterial } from '../../render/foliageSway'
import type { LeafSource } from '../../world/fallingLeaves'
import { isGreenGround, type PocketGround } from './groundCover'
import { SEA_RADIUS } from '../projection'
import { withSurfaceMapping } from '../surfaceMapping'
import { placementMapping } from './globe'
import { pockets, type Pocket } from './layout'
import { benchSeatsOf } from './benchSeats'
import { edgeCoverGeometry } from './edgeCover'
import { alvarGeometries, meadowGrassRoots, meadowTreeGeometries } from './meadow'
import { pathGeometries } from './paths'
import { emptyPocketParts, type PocketParts } from './pocketKit'
import { addPocketSignage } from './signage'
import { signLabelGroup } from './signLabelMeshes'
import { withLaneRecords } from './laneRecords'
import { withSolidFootprints } from './solidFootprints'
import { waterUniforms } from '../../render/waterSurface'
import { foamGeometries, shallowGeometries, sparkleGeometries, waveBandGeometries } from './waterMeshes'
import { isSolidWildFeature, isUnderWildRock, wildFeatures } from './wilds'

interface PocketChunk {
  meshes: Mesh[]
  labels: Group
  direction: Vector3
  visibleAboveDot: number
}

const VIEW_HORIZON_RADIANS = 1.3
const CHUNK_MARGIN_RADIANS = 0.1
const LEAF_CLUSTER_MINIMUM_RADIUS = 0.25
const FOAM_PULSE_SECONDS = 3
const FOAM_BRIGHT_COLOR = new Color('#f6fcf9')
const FOAM_DIM_COLOR = new Color('#c4ece3')
const WAVE_PULSE_SECONDS = 4.5
const WAVE_BRIGHT_COLOR = new Color('#a9e2da')
const WAVE_DIM_COLOR = new Color('#5fb3b0')
const SPARKLE_GROUP_COUNT = 3
const SPARKLE_TWINKLE_SECONDS = 1.6
const SPARKLE_BRIGHT_COLOR = new Color('#ffffff')
const SPARKLE_DIM_COLOR = new Color('#5fb3b0')

export type LeafTextureFor = (name: string) => Texture | null

export function builtParts(pocket: Pocket) {
  const parts = emptyPocketParts()
  withSurfaceMapping(placementMapping(pocket), () => {
    withSolidFootprints(parts.solids, () => {
      withLaneRecords(parts.lanes, () => {
        withSceneEntities(parts.entities, () => {
          withPavedAreas(parts.pavedAreas, () => {
            withSignsOfLife(parts.signsOfLife, () => {
              pocket.kit.build(parts)
              addPocketSignage(pocket, parts)
            })
          })
        })
      })
    })
  })
  parts.seats = benchSeatsOf(parts.structure)
  return parts
}

function hasVisibleContent(parts: PocketParts) {
  return (
    !parts.structure.isEmpty() ||
    !parts.painted.isEmpty() ||
    !parts.details.isEmpty() ||
    !parts.plants.isEmpty() ||
    !parts.signsOfLife.flags.isEmpty() ||
    parts.trees.length > 0
  )
}

function boundingSphereOf(meshes: Mesh[]) {
  const bounds = new Box3()
  meshes.forEach((mesh) => bounds.expandByObject(mesh))
  return bounds.getBoundingSphere(new Sphere())
}

function shadowCastingGeometries(parts: PocketParts) {
  const walls = parts.structure.isEmpty() ? [] : [parts.structure.toGeometry()]
  return [...walls, ...parts.trees.map((tree) => tree.trunk)]
}

function byLeafTexture(geometries: BufferGeometry[]) {
  const groups = new Map<string | null, BufferGeometry[]>()
  for (const geometry of geometries) {
    const texture: string | null = geometry.userData.leafTexture ?? null
    groups.set(texture, [...(groups.get(texture) ?? []), geometry])
  }
  return groups
}

function isLeafCard(geometry: BufferGeometry) {
  return geometry.userData.leafTexture !== undefined
}

function foliageMeshes(name: string, foliage: BufferGeometry[], leafTextureFor: LeafTextureFor, castsShadow = true) {
  return [...byLeafTexture(foliage)].map(([texture, crowns]) => {
    const mesh = new Mesh(mergeGeometries(crowns), swayingFoliageMaterial(texture ? leafTextureFor(texture) : null))
    mesh.name = texture ? `${name}-${texture}` : name
    mesh.castShadow = castsShadow
    mesh.receiveShadow = true
    mesh.userData.swaysInWind = true
    mesh.userData.excludeFromOutline = texture !== null
    return mesh
  })
}

function leafSourcesOf(trees: PocketParts['trees']): LeafSource[] {
  return trees.flatMap((tree) =>
    tree.crowns
      .filter((crown) => !crown.userData.isWood)
      .map((crown) => {
        crown.computeBoundingSphere()
        const sphere = crown.boundingSphere!
        return {
          centre: sphere.center.clone(),
          radius: sphere.radius,
          color: new Color().fromBufferAttribute(crown.getAttribute('color') as BufferAttribute, 0),
        }
      })
      .filter((source) => source.radius >= LEAF_CLUSTER_MINIMUM_RADIUS),
  )
}

function flagMeshes(name: string, parts: PocketParts) {
  if (parts.signsOfLife.flags.isEmpty()) return []
  const mesh = new Mesh(parts.signsOfLife.flags.toGeometry(), wavingFlagMaterial())
  mesh.name = `pocket-${name}-flags`
  mesh.receiveShadow = true
  return [mesh]
}

function paintedMeshes(name: string, parts: PocketParts) {
  if (parts.painted.isEmpty()) return []
  return [mergedMesh(`pocket-${name}-painted`, [parts.painted.toGeometry()], true)]
}

function chunkMeshes(name: string, parts: PocketParts, leafTextureFor: LeafTextureFor) {
  const casting = shadowCastingGeometries(parts)
  const castingMeshes = casting.length > 0 ? [mergedMesh(`pocket-${name}`, casting, true, 'pocket')] : []
  const foliage = foliageMeshes(
    `pocket-${name}-foliage`,
    parts.trees.flatMap((tree) => tree.crowns),
    leafTextureFor,
  )
  const groundSoups = [parts.details, parts.plants].filter((soup) => !soup.isEmpty())
  const groundMeshes =
    groundSoups.length === 0
      ? []
      : [
          mergedMesh(
            `pocket-${name}-ground`,
            groundSoups.map((soup) => soup.toGeometry()),
            false,
            'pocket',
          ),
        ]
  return [...castingMeshes, ...foliage, ...flagMeshes(name, parts), ...paintedMeshes(name, parts), ...groundMeshes]
}

function chunkOf(name: string, parts: PocketParts, leafTextureFor: LeafTextureFor): PocketChunk {
  const meshes = chunkMeshes(name, parts, leafTextureFor)
  const sphere = boundingSphereOf(meshes)
  const radius = sphere.radius / SEA_RADIUS + CHUNK_MARGIN_RADIANS
  return {
    meshes,
    labels: signLabelGroup(parts.labels),
    direction: sphere.center.clone().normalize(),
    visibleAboveDot: Math.cos(Math.min(Math.PI, radius + VIEW_HORIZON_RADIANS)),
  }
}

function doubleSided(mesh: Mesh) {
  ;(mesh.material as ReturnType<typeof toonMaterial>).side = DoubleSide
  return mesh
}

function interiorRoofMeshes(name: string, parts: PocketParts) {
  return parts.interiorRoofs.map((interiorRoof, index) => ({
    mesh: doubleSided(mergedMesh(`pocket-${name}-roof-${index}`, [interiorRoof.roof.toGeometry()], true)),
    containsDirection: interiorRoof.containsDirection,
  }))
}

function collisionOf(parts: PocketParts) {
  const walls = [parts.structure, parts.painted].filter((soup) => !soup.isEmpty()).map((soup) => soup.toCollisionGeometry())
  const walkableDecals = parts.details.isEmpty() ? [] : [parts.details.toCollisionGeometry()]
  return [...walls, ...walkableDecals, ...withoutColors(parts.trees.map((tree) => tree.trunk))]
}

function foamMesh() {
  const mesh = new Mesh(mergeGeometries(foamGeometries()), toonMaterial({ color: FOAM_BRIGHT_COLOR.clone() }))
  mesh.name = 'foam'
  mesh.receiveShadow = true
  return mesh
}

function pulsingWaterMesh(name: string, geometry: BufferGeometry, color: Color) {
  const mesh = new Mesh(geometry, toonMaterial({ color: color.clone(), variation: 'none' }))
  mesh.name = name
  mesh.receiveShadow = true
  mesh.userData.excludeFromOutline = true
  return mesh
}

function pulseBetween(mesh: Mesh, dim: Color, bright: Color, phase: number) {
  const pulse = (Math.sin(phase * Math.PI * 2) + 1) / 2
  ;(mesh.material as ReturnType<typeof toonMaterial>).color.lerpColors(dim, bright, MathUtils.smoothstep(pulse, 0, 1))
}

export function greenGrassRoots(grounds: (PocketGround & { parts: Pick<PocketParts, 'grassRoots'> })[]) {
  const allRoots = [...grounds.flatMap(({ parts }) => parts.grassRoots), ...meadowGrassRoots()]
  return allRoots.filter((root) => {
    const direction = root.position.clone().normalize()
    return isGreenGround(direction, grounds) && !isUnderWildRock(direction)
  })
}

function edgeCoverMesh(grounds: PocketGround[]) {
  const geometry = edgeCoverGeometry(grounds)
  if (!geometry) return []
  const mesh = new Mesh(geometry, swayingFoliageMaterial())
  mesh.name = 'edge-cover'
  mesh.receiveShadow = true
  mesh.userData.swaysInWind = true
  return [mesh]
}

export function createKalmarWorld(leafTextureFor: LeafTextureFor) {
  const entries = Object.entries<Pocket>(pockets).map(([name, pocket]) => ({ name, pocket, parts: builtParts(pocket) }))
  const chunks = entries.filter(({ parts }) => hasVisibleContent(parts)).map(({ name, parts }) => chunkOf(name, parts, leafTextureFor))
  const interiorRoofs = entries.flatMap(({ name, parts }) => interiorRoofMeshes(name, parts))
  const meadowTrees = meadowTreeGeometries()
  const grass = createGrass({ roots: greenGrassRoots(entries) })
  const wildRocks = wildFeatures()
    .filter(isSolidWildFeature)
    .flatMap((feature) => feature.geometries)
  const wildPlantPieces = wildFeatures()
    .filter((feature) => !isSolidWildFeature(feature))
    .flatMap((feature) => feature.geometries)
  const wildPlants = wildPlantPieces.filter((geometry) => !isLeafCard(geometry))
  const wildPlantCards = wildPlantPieces.filter(isLeafCard)
  const foam = foamMesh()
  const waveBands = pulsingWaterMesh('wave-bands', mergeGeometries(waveBandGeometries()), WAVE_BRIGHT_COLOR)
  const sparkles = sparkleGeometries(SPARKLE_GROUP_COUNT).map((geometry, index) => pulsingWaterMesh(`sparkles-${index}`, geometry, SPARKLE_BRIGHT_COLOR))
  const foamMaterial = foam.material as ReturnType<typeof toonMaterial>

  const group = new Group()
  group.name = 'kalmar-world'
  group.add(
    ...chunks.flatMap((chunk) => [...chunk.meshes, chunk.labels]),
    ...interiorRoofs.map((interiorRoof) => interiorRoof.mesh),
    mergedMesh('paths', pathGeometries(), false, 'gravel'),
    mergedMesh(
      'meadow-tree-trunks',
      meadowTrees.map((tree) => tree.trunk),
      true,
    ),
    ...foliageMeshes(
      'meadow-tree-foliage',
      meadowTrees.flatMap((tree) => tree.crowns),
      leafTextureFor,
    ),
    mergedMesh('alvar', alvarGeometries(), true),
    mergedMesh('wild-rocks', wildRocks, true),
    mergedMesh('wild-plants', wildPlants, false),
    ...foliageMeshes('wild-plant-cards', wildPlantCards, leafTextureFor, false),
    mergedMesh('shallows', shallowGeometries(), false),
    foam,
    waveBands,
    ...sparkles,
    grass.object,
    ...edgeCoverMesh(entries),
  )

  function pulseFoam(elapsedSeconds: number) {
    const pulse = (Math.sin((elapsedSeconds / FOAM_PULSE_SECONDS) * Math.PI * 2) + 1) / 2
    foamMaterial.color.lerpColors(FOAM_DIM_COLOR, FOAM_BRIGHT_COLOR, MathUtils.smoothstep(pulse, 0, 1))
  }

  function animateWater(elapsedSeconds: number) {
    waterUniforms.waterTime.value = elapsedSeconds
    pulseBetween(waveBands, WAVE_DIM_COLOR, WAVE_BRIGHT_COLOR, elapsedSeconds / WAVE_PULSE_SECONDS)
    sparkles.forEach((sparkle, index) =>
      pulseBetween(sparkle, SPARKLE_DIM_COLOR, SPARKLE_BRIGHT_COLOR, elapsedSeconds / SPARKLE_TWINKLE_SECONDS + index / SPARKLE_GROUP_COUNT),
    )
  }

  function cullChunks(characterPosition: Vector3) {
    const characterDirection = characterPosition.clone().normalize()
    for (const chunk of chunks) {
      const isVisible = chunk.direction.dot(characterDirection) > chunk.visibleAboveDot
      chunk.meshes.forEach((mesh) => (mesh.visible = isVisible))
      chunk.labels.visible = isVisible
    }
  }

  function hideRoofsAboveCharacter(characterPosition: Vector3) {
    const characterDirection = characterPosition.clone().normalize()
    for (const interiorRoof of interiorRoofs) interiorRoof.mesh.visible = !interiorRoof.containsDirection(characterDirection)
  }

  return {
    group,
    collisionGeometries: [
      ...entries.flatMap(({ parts }) => collisionOf(parts)),
      ...withoutColors(pathGeometries()),
      ...withoutColors(meadowTrees.map((tree) => tree.trunk)),
      ...withoutColors(wildRocks),
    ],
    footprints: entries.flatMap(({ parts }) => parts.footprints),
    benchSeats: entries.flatMap(({ parts }) => parts.seats),
    chimneyTops: entries.flatMap(({ parts }) => parts.signsOfLife.chimneyTops),
    leafSources: [...entries.flatMap(({ parts }) => leafSourcesOf(parts.trees)), ...leafSourcesOf(meadowTrees)],
    solidsByPocket: Object.fromEntries(entries.map(({ name, parts }) => [name, parts.solids])),
    update(frame: { elapsedSeconds: number; characterPosition: Vector3; characterSpeed: number }) {
      setFoliageTime(frame.elapsedSeconds)
      keepPlayerInSight(frame.characterPosition)
      grass.update(frame)
      pulseFoam(frame.elapsedSeconds)
      animateWater(frame.elapsedSeconds)
      cullChunks(frame.characterPosition)
      hideRoofsAboveCharacter(frame.characterPosition)
    },
  }
}
