import { asEntity } from '../../sceneEntities'
import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { UnitPoint } from '../../../sphericalGeometry'
import { addBench, addBlossomTree, addFlowerBed, addHedge, addPad, frameAt, LAWN_LIFT } from '../../decor'
import type { PocketParts } from '../../pocketKit'

const GARDEN_WEST = -6.6
const GARDEN_EAST = -4.5
const GARDEN_SOUTH = 3
const GARDEN_NORTH = 6.2
const HEDGE_HALF_THICKNESS = 0.15
const SUNDIAL_CENTRE: UnitPoint = [-5.5, 4.6]

const COLORS = {
  lawn: new Color('#8fd069'),
  stone: new Color('#cfc7b4'),
}

function addHedgeBoundary(parts: PocketParts) {
  const middleNorth = (GARDEN_SOUTH + GARDEN_NORTH) / 2
  const middleEast = (GARDEN_WEST + GARDEN_EAST) / 2
  addHedge(parts.structure, frameAt([GARDEN_WEST, middleNorth], HEDGE_HALF_THICKNESS, (GARDEN_NORTH - GARDEN_SOUTH) / 2))
  addHedge(parts.structure, frameAt([middleEast, GARDEN_NORTH], (GARDEN_EAST - GARDEN_WEST) / 2, HEDGE_HALF_THICKNESS))
  addHedge(parts.structure, frameAt([GARDEN_WEST + 0.6, GARDEN_SOUTH], 0.6, HEDGE_HALF_THICKNESS))
}

function addSundial(parts: PocketParts) {
  const profile = [
    { radius: 0.3, height: 0 },
    { radius: 0.2, height: 0.2 },
    { radius: 0.08, height: 0.3 },
    { radius: 0.08, height: 0.6 },
    { radius: 0.25, height: 0.66 },
    { radius: 0, height: 0.66 },
  ]
  asEntity('sundial', () => lathe(parts.structure, SUNDIAL_CENTRE, profile, 8, COLORS.stone))
}

export function addKitchenGarden(parts: PocketParts) {
  addPad(parts.details, frameAt([-5.55, 4.6], 1.05, 1.6), LAWN_LIFT, COLORS.lawn)
  addHedgeBoundary(parts)
  addSundial(parts)
  addFlowerBed(parts, frameAt([-5.5, 3.7], 0.5, 0.3), 8101)
  addFlowerBed(parts, frameAt([-5.5, 5.5], 0.5, 0.3), 8102)
  addBlossomTree(parts, [-6, 4.6], 8103)
  addBench(parts.structure, [-4.8, 4.6], 270)
}
