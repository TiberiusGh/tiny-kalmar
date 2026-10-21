import { Color } from 'three'
import { circleRing } from '../../../buildings/orientedFrame'
import { lathe } from '../../../buildings/primitives'
import { addDiscPad, SAND_LIFT } from '../../decor'
import { addFence } from '../../furniture'
import type { PocketParts } from '../../pocketKit'
import { box, localSpace, rod, rodPath } from '../../propShapes'
import { MONKEY_ISLAND } from './enclosures'

const WALL_RADIUS = MONKEY_ISLAND.moatRadius + 0.1
const WALL_SEGMENT_COUNT = 14
const MOUND_HEIGHT = 0.28
const PLATFORM_BOTTOM = 0.55

const COLORS = {
  bank: new Color('#cdb98a'),
  moat: new Color('#3f8fa5'),
  moatLight: new Color('#6bb7c8'),
  earth: new Color('#8a6a4c'),
  grass: new Color('#6fae55'),
  deadWood: new Color('#7a6a58'),
  plank: new Color('#a37650'),
  rope: new Color('#c9b48a'),
}

function addMoat(parts: PocketParts) {
  const { centre, moatRadius } = MONKEY_ISLAND
  addDiscPad(parts.details, centre, moatRadius + 0.3, SAND_LIFT, COLORS.bank)
  addDiscPad(parts.details, centre, moatRadius, SAND_LIFT + 0.003, COLORS.moat)
  addDiscPad(parts.details, centre, moatRadius * 0.82, SAND_LIFT + 0.006, COLORS.moatLight)
}

function addMound(parts: PocketParts) {
  const { centre, radius } = MONKEY_ISLAND
  lathe(parts.structure, centre, [{ radius: radius + 0.06, height: -0.05 }, { radius, height: 0.12 }, { radius: radius - 0.05, height: MOUND_HEIGHT }], 10, COLORS.earth)
  lathe(parts.structure, centre, [{ radius: radius - 0.05, height: MOUND_HEIGHT }, { radius: radius * 0.5, height: MOUND_HEIGHT + 0.03 }, { radius: 0, height: MOUND_HEIGHT + 0.04 }], 10, COLORS.grass)
}

function addDeadTree(parts: PocketParts) {
  const space = localSpace(MONKEY_ISLAND.centre, 0)
  const trunkBase = space.point(-0.15, 0.08)
  lathe(parts.structure, trunkBase, [{ radius: 0.11, height: MOUND_HEIGHT }, { radius: 0.08, height: 0.9 }, { radius: 0.05, height: 1.45 }], 5, COLORS.deadWood)
  const branches: [number, number, number][] = [[0.2, 0.12, 1.3], [-0.2, -0.1, 1.2], [0.05, -0.25, 1.55], [-0.1, 0.25, 1.6]]
  for (const [along, across, height] of branches) rod(parts.structure, space.position(-0.15, 0.08, height - 0.35), space.position(-0.15 + along, 0.08 + across, height), 0.028, COLORS.deadWood, 4)
}

function addClimbingFrame(parts: PocketParts) {
  const space = localSpace(MONKEY_ISLAND.centre, 0)
  const platformCentre = { along: 0.16, across: -0.08 }
  box(parts.structure, space, { ...platformCentre, halfLength: 0.15, halfWidth: 0.12, bottom: PLATFORM_BOTTOM, top: PLATFORM_BOTTOM + 0.04 }, COLORS.plank)
  for (const alongSide of [-1, 1]) {
    for (const acrossSide of [-1, 1]) {
      const along = platformCentre.along + alongSide * 0.12
      const across = platformCentre.across + acrossSide * 0.09
      rod(parts.structure, space.position(along, across, MOUND_HEIGHT - 0.04), space.position(along, across, PLATFORM_BOTTOM), 0.025, COLORS.deadWood, 4)
    }
  }
  rodPath(parts.structure, [space.position(-0.15 + 0.2, 0.08 + 0.12, 1.3), space.position(0.0, 0.0, 0.85), space.position(platformCentre.along - 0.15, platformCentre.across, PLATFORM_BOTTOM + 0.04)], 0.01, COLORS.rope, 3)
}

function addMoatWall(parts: PocketParts) {
  const ring = circleRing(MONKEY_ISLAND.centre, WALL_RADIUS, WALL_SEGMENT_COUNT, 0)
  addFence(parts.structure, [...ring, ring[0]], 'stone')
}

export function addMonkeyIsland(parts: PocketParts) {
  addMoat(parts)
  addMound(parts)
  addDeadTree(parts)
  addClimbingFrame(parts)
  addMoatWall(parts)
}
