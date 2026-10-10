import type { Vector3 } from 'three'
import type { UnitPoint } from '../sphericalGeometry'
import { placementMapping } from './globe'
import { pockets, type Pocket } from './layout'

function pocketWithPlace(name: string) {
  const pocket = Object.values<Pocket>(pockets).find((candidate) => name in candidate.kit.places)
  if (!pocket) throw new Error(`No pocket has a place named ${name}`)
  return pocket
}

export function placeDirection(name: string, offset: UnitPoint = [0, 0]): Vector3 {
  const pocket = pocketWithPlace(name)
  const [east, north] = pocket.kit.places[name]
  return placementMapping(pocket).directionAt([east + offset[0], north + offset[1]])
}
