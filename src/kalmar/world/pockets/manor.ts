import type { PocketKit, PocketParts } from '../pocketKit'
import { addKitchenGarden } from './manor/garden'
import { addMainHouse } from './manor/mainHouse'
import { addOutbuildings, addStuccoRows } from './manor/outbuildings'
import { addCourtyardPaving, addEntranceFurniture, addStreetTrees } from './manor/surroundings'

function build(parts: PocketParts) {
  addCourtyardPaving(parts)
  addMainHouse(parts)
  addOutbuildings(parts)
  addKitchenGarden(parts)
  addStuccoRows(parts)
  addEntranceFurniture(parts)
  addStreetTrees(parts)
}

export const manor: PocketKit = {
  build,
  flatRadius: 9,
  waterBodies: [],
  places: {},
  walkRoutes: [
    [
      [1.7, 7.5],
      [1.7, 3.4],
      [1.3, 1.2],
      [0, 0],
    ],
    [
      [-7.5, 1.5],
      [-4.5, 1.2],
      [-1.8, 0.5],
      [0, 0],
    ],
    [
      [-4.4, -6.2],
      [-3.6, -3.6],
      [-1.6, -1],
      [0, 0],
    ],
    [
      [7.3, 2.1],
      [5.5, 1.5],
      [3, 0.8],
      [0, 0],
    ],
  ],
}
