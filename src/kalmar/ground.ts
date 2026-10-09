import { Color, Mesh, MathUtils, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { toonMaterial } from '../render/toonMaterial'
import { createGrass, type GrassRoot } from '../world/grass'
import { mergedMesh, withoutColors } from './meshParts'
import { LAND_TOP_RADIUS } from './projection'
import { allBridgeGeometries } from './ground/bridges'
import { cityWallGeometries } from './ground/cityWall'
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

function foamMesh() {
  const material = toonMaterial({ color: FOAM_BRIGHT_COLOR })
  const mesh = new Mesh(mergeGeometries(foamGeometries()), material)
  mesh.name = 'kalmar-foam'
  mesh.receiveShadow = true
  return mesh
}

export function createGround(farsideGrassRoots: GrassRoot[]) {
  const bridges = allBridgeGeometries()
  const solidStructureParts = [...cityWallGeometries(), ...bridges.decks]
  const structureParts = [...solidStructureParts, ...bridges.railings]
  const trees = allTrees()
  const treeTrunks = trees.map((tree) => tree.trunk)
  const treeParts = trees.flatMap((tree) => [tree.trunk, ...tree.crowns])
  const grass = createGrass({ roots: [...parkGrassRoots(), ...farsideGrassRoots] })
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
      grass.object,
    ],
    collisionGeometries: withoutColors([...solidStructureParts, ...treeTrunks]),
    update: (frame: { elapsedSeconds: number; characterPosition: Vector3; characterSpeed: number }) => {
      grass.update(frame)
      pulseFoam(frame.elapsedSeconds)
    },
  }
}
