import { Color } from 'three'
import { lathe, prism } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addFlowerBed, addLampPost, addMeadowGrass, addTrees, frameAt } from '../../decor'
import { addBarrel, addBoat, addCrates, addFence, addJetty, addLane, addPlanter, addSignpost } from '../../furniture'
import { addHouseRow } from '../../houseRows'
import type { PocketParts } from '../../pocketKit'

const LANE_HALF_WIDTH = 0.7
const WOOD = new Color('#8a5a44')
const ROCK_COLORS = [new Color('#8e8f93'), new Color('#6f7378')]

const LANES: UnitPoint[][] = [
  [[3.3, 9.7], [3.2, 6], [1.5, 3.8], [0.15, 1.5]],
  [[8.9, -4.9], [7.6, -3.4], [5.6, -1.4], [5.4, 1.4], [5.2, 3], [3.2, 6]],
  [[5.6, -1.4], [4.7, -1.7]],
]

const OUTCROP_ROCKS: { point: UnitPoint; radius: number; height: number }[] = [
  { point: [-3.2, -3.8], radius: 1, height: 0.7 },
  { point: [-5.8, -5.2], radius: 0.8, height: 0.6 },
  { point: [1.2, -5.4], radius: 1, height: 0.8 },
  { point: [6.4, -7.2], radius: 0.8, height: 0.5 },
  { point: [7, 0.8], radius: 0.7, height: 0.5 },
  { point: [-5.4, 4.4], radius: 0.9, height: 0.6 },
]

const GARDEN_WALL_WEST = -9.2
const GARDEN_WALL_EAST = -4.2
const GARDEN_WALL_NORTH = 3.2
const GARDEN_WALL_SOUTH = -2.4
const GARDEN_GATE: [number, number] = [-7.8, -5]

function addLanes(parts: PocketParts) {
  LANES.forEach((lane) => addLane(parts.details, lane, LANE_HALF_WIDTH, 'gravel'))
}

function addOutcropRocks(parts: PocketParts) {
  OUTCROP_ROCKS.forEach((rock, index) => {
    const profile = [{ radius: rock.radius, height: -0.3 }, { radius: rock.radius * 0.9, height: rock.height * 0.55 }, { radius: rock.radius * 0.5, height: rock.height }, { radius: 0, height: rock.height * 1.08 }]
    lathe(parts.structure, rock.point, profile, 7, ROCK_COLORS[index % 2], index * 0.4)
  })
}

function addCottageGarden(parts: PocketParts) {
  addFence(parts.structure, [[GARDEN_GATE[0], GARDEN_WALL_SOUTH], [GARDEN_WALL_WEST, GARDEN_WALL_SOUTH], [GARDEN_WALL_WEST, GARDEN_WALL_NORTH], [GARDEN_WALL_EAST, GARDEN_WALL_NORTH], [GARDEN_WALL_EAST, GARDEN_WALL_SOUTH], [GARDEN_GATE[1], GARDEN_WALL_SOUTH]], 'stone')
  addFlowerBed(parts, frameAt([-8.2, 2.2], 0.7, 0.4), 9700)
  addFlowerBed(parts, frameAt([-5, 2.2], 0.6, 0.4), 9701)
  addFlowerBed(parts, frameAt([-8.4, -1], 0.5, 0.5), 9702)
  addPlanter(parts.structure, [-4.7, -1.4])
  addBench(parts.structure, [-6.4, -1.2], 0)
}

function addPicnicSpot(parts: PocketParts) {
  prism(parts.structure, frameAt([-3.8, 5.4], 0.6, 0.35), 0.4, 0.55, WOOD, WOOD)
  prism(parts.structure, frameAt([-3.8, 5.4], 0.12, 0.25), 0, 0.4, WOOD, WOOD)
  addBench(parts.structure, [-3.8, 4.7], 0)
  addBench(parts.structure, [-3.8, 6.1], 180)
}

function addBoathouse(parts: PocketParts) {
  addHouseRow(parts, { start: [2.2, -2], headingDegrees: 0, widths: [2.2], depth: 1.2, levels: [1], palette: 'falu' })
  addJetty(parts.structure, [3.3, -2.5], [3.3, -6.2], 0.4)
  addBoat(parts.structure, [5.4, -4.8], 100, 1.6, new Color('#4fa7d9'))
  addBoat(parts.structure, [1.4, -4], 80, 1.4, new Color('#f5c542'))
  addCrates(parts.structure, [4.9, -2.5])
  addBarrel(parts.structure, [4.6, -1.7])
}

function addEastMeadow(parts: PocketParts) {
  addFlowerBed(parts, frameAt([8, 3.2], 0.9, 0.5), 9710)
  addFlowerBed(parts, frameAt([7.6, 6.2], 0.6, 0.9), 9711)
  addFlowerBed(parts, frameAt([9, -1.2], 0.5, 0.8), 9712)
  addBench(parts.structure, [7.4, 1.4], 90)
  addBench(parts.structure, [7.2, -1.6], 90)
  addCrates(parts.structure, [8.6, 8.6])
  addBarrel(parts.structure, [9.1, 7.7])
  addFence(parts.structure, [[6.4, 4.4], [6.4, 8.4], [9.6, 8.4]], 'wood')
  addHouseRow(parts, { start: [0.2, 8.6], headingDegrees: 0, widths: [2], depth: 1.2, levels: [2], palette: 'falu' })
}

function addPointFurniture(parts: PocketParts) {
  addFence(parts.structure, [[5.4, 8.4], [5.4, 10.6]], 'stone')
  addSignpost(parts.structure, [2, 9])
  addSignpost(parts.structure, [8, -3.6])
  addLampPost(parts.structure, [4.4, 6.6])
  addLampPost(parts.structure, [6.6, -2.4])
}

export function addLighthousePoint(parts: PocketParts) {
  addLanes(parts)
  addOutcropRocks(parts)
  addCottageGarden(parts)
  addPicnicSpot(parts)
  addBoathouse(parts)
  addEastMeadow(parts)
  addPointFurniture(parts)
  addTrees(parts, [[-9, 5.2], [-8.2, 8.4], [-2.4, 8.4], [9.4, 3.6], [10, 0.4]], 9500)
  addMeadowGrass(parts, frameAt([-6, 7], 3, 2), 50, 9601)
}
