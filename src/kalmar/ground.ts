import { Color, Mesh, MathUtils, Vector3, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toonMaterial } from '../render/toonMaterial'
import { createGrass } from '../world/grass'
import { mergedMesh, withoutColors } from './meshParts'
import { LAND_TOP_RADIUS } from './projection'
import { allBridgeGeometries } from './ground/bridges'
import { cityWallGeometries } from './ground/cityWall'
import { createCountrysideContent } from './ground/countryside'
import { parkGrassRoots, parkTreePoints } from './ground/parkPlants'
import { pavingGeometries } from './ground/paving'
import { treeGeometries } from './ground/trees'
import { foamGeometries, shallowWaterGeometries } from './ground/water'
import { kalmarWorld } from './worldData'

const PARK_TREE_GROUND_HEIGHT = 0.04
const FOAM_PULSE_SECONDS = 3
const FOAM_BRIGHT_COLOR = new Color('#f6fcf9')
const FOAM_DIM_COLOR = new Color('#c4ece3')

function allTrees() {
  const osmTrees = kalmarWorld.trees.map((point, index) => treeGeometries(point, index + 1))
  const parkTrees = parkTreePoints().map((point, index) => treeGeometries(point, index + 1000, LAND_TOP_RADIUS + PARK_TREE_GROUND_HEIGHT))
  return [...osmTrees, ...parkTrees]
}

function octantKey(direction: Vector3) {
  return [direction.x, direction.y, direction.z].map((component) => (component < 0 ? 'n' : 'p')).join('')
}

function countrysideTreeMeshes(trees: ReturnType<typeof createCountrysideContent>['trees']) {
  const partsByOctant = new Map<string, BufferGeometry[]>()
  for (const tree of trees) {
    const key = octantKey(tree.direction)
    const parts = partsByOctant.get(key) ?? []
    parts.push(tree.geometries.trunk, ...tree.geometries.crowns)
    partsByOctant.set(key, parts)
  }
  return [...partsByOctant].map(([key, parts]) => mergedMesh(`kalmar-countryside-trees-${key}`, parts, true))
}

function foamMesh() {
  const material = toonMaterial({ color: FOAM_BRIGHT_COLOR })
  const mesh = new Mesh(mergeGeometries(foamGeometries()), material)
  mesh.name = 'kalmar-foam'
  mesh.receiveShadow = true
  return mesh
}

export function createGround() {
  const bridges = allBridgeGeometries()
  const solidStructureParts = [...cityWallGeometries(), ...bridges.decks]
  const structureParts = [...solidStructureParts, ...bridges.railings]
  const trees = allTrees()
  const treeTrunks = trees.map((tree) => tree.trunk)
  const treeParts = trees.flatMap((tree) => [tree.trunk, ...tree.crowns])
  const countryside = createCountrysideContent()
  const countrysideTrunks = countryside.trees.map((tree) => tree.geometries.trunk)
  const grass = createGrass({ roots: [...parkGrassRoots(), ...countryside.grassRoots] })
  const foam = foamMesh()
  const foamMaterial = foam.material as ReturnType<typeof toonMaterial>

  function pulseFoam(elapsedSeconds: number) {
    const pulse = (Math.sin((elapsedSeconds / FOAM_PULSE_SECONDS) * Math.PI * 2) + 1) / 2
    foamMaterial.color.lerpColors(FOAM_DIM_COLOR, FOAM_BRIGHT_COLOR, MathUtils.smoothstep(pulse, 0, 1))
  }

  return {
    meshes: [
      mergedMesh('kalmar-ground', pavingGeometries(), false),
      mergedMesh('kalmar-shallows', shallowWaterGeometries(), false),
      foam,
      mergedMesh('kalmar-structures', structureParts, true),
      mergedMesh('kalmar-trees', treeParts, true),
      mergedMesh('kalmar-countryside-ground', countryside.groundParts, false),
      mergedMesh('kalmar-countryside-buildings', [...countryside.cottageParts, ...countryside.fenceParts], true),
      ...countrysideTreeMeshes(countryside.trees),
      grass.object,
    ],
    collisionGeometries: withoutColors([...solidStructureParts, ...treeTrunks, ...countrysideTrunks, ...countryside.cottageSolids]),
    update: (frame: { elapsedSeconds: number; characterPosition: Vector3; characterSpeed: number }) => {
      grass.update(frame)
      pulseFoam(frame.elapsedSeconds)
    },
  }
}
