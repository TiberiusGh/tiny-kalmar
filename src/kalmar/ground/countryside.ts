import { Vector3, type BufferGeometry } from 'three'
import { createSeededRandom, type SeededRandom } from '../../world/seededRandom'
import type { GrassRoot } from '../../world/grass'
import { unitsToDirection } from '../projection'
import { fieldGeometries } from './countrysideFields'
import { countrysideLayout } from './countrysideLayout'
import { pathGeometry, pathNormal, type CountrysidePath } from './countrysidePaths'
import { cottageGeometries, type Cottage } from './cottages'
import { fenceGeometries } from './fences'
import { directionAtOffset, tangentFrameAt } from './tangentFrame'
import { terrainRadiusAt } from './terrain'
import { treeGeometriesAtDirection } from './trees'

const GRASS_SEED = 8123
const GRASS_LIFT = 0.02
const BLADES_PER_PATH_POINT = 60
const PATH_GRASS_HALF_WIDTH = 3.2
const PATH_GRASS_HALF_LENGTH = 0.6
const BLADES_PER_COTTAGE = 450
const COTTAGE_GRASS_RADIUS = 3.8
const TREE_SEED_OFFSET = 5000
const GARDEN_HALF_WIDTH = 3.4
const GARDEN_BACK = -2.8
const GARDEN_FRONT = 3.2
const GARDEN_GATE_HALF_WIDTH = 1

function gardenFenceGeometries(cottage: Cottage) {
  const frame = tangentFrameAt(cottage.direction, cottage.yaw)
  return fenceGeometries(frame, [
    [-GARDEN_GATE_HALF_WIDTH, GARDEN_FRONT],
    [-GARDEN_HALF_WIDTH, GARDEN_FRONT],
    [-GARDEN_HALF_WIDTH, GARDEN_BACK],
    [GARDEN_HALF_WIDTH, GARDEN_BACK],
    [GARDEN_HALF_WIDTH, GARDEN_FRONT],
    [GARDEN_GATE_HALF_WIDTH, GARDEN_FRONT],
  ])
}

function grassRootAt(direction: Vector3): GrassRoot {
  return { position: direction.clone().multiplyScalar(terrainRadiusAt(direction) + GRASS_LIFT), up: direction }
}

function pathGrassRoots(path: CountrysidePath, random: SeededRandom) {
  return path.points.flatMap(([east, north], index) => {
    const [normalEast, normalNorth] = pathNormal(path, index)
    return Array.from({ length: BLADES_PER_PATH_POINT }, () => {
      const side = random.range(-PATH_GRASS_HALF_WIDTH, PATH_GRASS_HALF_WIDTH)
      const along = random.range(-PATH_GRASS_HALF_LENGTH, PATH_GRASS_HALF_LENGTH)
      return grassRootAt(unitsToDirection(east + normalEast * side + normalNorth * along, north + normalNorth * side - normalEast * along))
    })
  })
}

function cottageGrassRoots(cottage: Cottage, random: SeededRandom) {
  const frame = tangentFrameAt(cottage.direction)
  return Array.from({ length: BLADES_PER_COTTAGE }, () => {
    const angle = random.range(0, Math.PI * 2)
    const distance = COTTAGE_GRASS_RADIUS * Math.sqrt(random.next())
    return grassRootAt(directionAtOffset(frame, Math.cos(angle) * distance, Math.sin(angle) * distance))
  })
}

export function createCountrysideContent() {
  const layout = countrysideLayout()
  const random = createSeededRandom(GRASS_SEED)
  const cottages = layout.cottages.map((cottage, index) => cottageGeometries(cottage, index + 1))
  const trees = layout.treeDirections.map((direction, index) => ({
    direction,
    geometries: treeGeometriesAtDirection(direction, index + TREE_SEED_OFFSET, terrainRadiusAt(direction)),
  }))
  const groundParts: BufferGeometry[] = [...layout.paths.map(pathGeometry), ...layout.fields.flatMap((field, index) => fieldGeometries(field, index))]
  return {
    groundParts,
    cottageParts: cottages.flatMap((cottage) => cottage.visible),
    cottageSolids: cottages.flatMap((cottage) => cottage.solid),
    fenceParts: layout.cottages.flatMap(gardenFenceGeometries),
    trees,
    grassRoots: [...layout.paths.flatMap((path) => pathGrassRoots(path, random)), ...layout.cottages.flatMap((cottage) => cottageGrassRoots(cottage, random))],
  }
}
