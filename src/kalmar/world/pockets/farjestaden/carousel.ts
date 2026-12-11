import { Color } from 'three'
import { lathe } from '../../../buildings/primitives'
import type { TriangleSoup } from '../../../buildings/triangleSoup'
import type { UnitPoint } from '../../../sphericalGeometry'
import type { PocketParts } from '../../pocketKit'
import { localSpace, rod } from '../../propShapes'
import { asEntity } from '../../sceneEntities'
import { blob, stripedCone, stripedSkirt } from './shapes'

const CAROUSEL_CENTRE: UnitPoint = [-1.65, -1.6]
const PLATFORM_RADIUS = 0.8
const PLATFORM_TOP = 0.12
const DRUM_RADIUS = 0.24
const CANOPY_RADIUS = 0.95
const CANOPY_EAVE = 1.45
const CANOPY_APEX = 1.95
const HORSE_RING_RADIUS = 0.58
const HORSE_COUNT = 6
const SEGMENTS = 12

const COLORS = {
  deck: new Color('#a8453c'),
  deckEdge: new Color('#f5c542'),
  mirror: new Color('#c8d0d8'),
  gold: new Color('#f5c542'),
  canopy: [new Color('#c8302f'), new Color('#f4f1e8')],
  skirt: [new Color('#f5c542'), new Color('#c8302f')],
  horses: [new Color('#f4f1e8'), new Color('#8a5a2b'), new Color('#f06a8b'), new Color('#4fa7d9')],
  mane: new Color('#2f2f33'),
}

function addPlatformAndDrum(soup: TriangleSoup) {
  lathe(
    soup,
    CAROUSEL_CENTRE,
    [
      { radius: PLATFORM_RADIUS, height: 0 },
      { radius: PLATFORM_RADIUS, height: PLATFORM_TOP - 0.03 },
    ],
    SEGMENTS,
    COLORS.deckEdge,
  )
  lathe(
    soup,
    CAROUSEL_CENTRE,
    [
      { radius: PLATFORM_RADIUS, height: PLATFORM_TOP - 0.03 },
      { radius: PLATFORM_RADIUS - 0.04, height: PLATFORM_TOP },
      { radius: 0, height: PLATFORM_TOP },
    ],
    SEGMENTS,
    COLORS.deck,
  )
  lathe(
    soup,
    CAROUSEL_CENTRE,
    [
      { radius: DRUM_RADIUS, height: PLATFORM_TOP },
      { radius: DRUM_RADIUS, height: CANOPY_EAVE },
    ],
    8,
    COLORS.mirror,
  )
  for (const [bottom, top] of [
    [PLATFORM_TOP, 0.2],
    [CANOPY_EAVE - 0.16, CANOPY_EAVE],
  ]) {
    lathe(
      soup,
      CAROUSEL_CENTRE,
      [
        { radius: DRUM_RADIUS + 0.03, height: bottom },
        { radius: DRUM_RADIUS + 0.03, height: top },
      ],
      8,
      COLORS.gold,
    )
  }
}

function addCanopy(soup: TriangleSoup) {
  stripedCone(soup, CAROUSEL_CENTRE, CANOPY_RADIUS, CANOPY_EAVE, CANOPY_APEX, COLORS.canopy, SEGMENTS)
  stripedSkirt(soup, CAROUSEL_CENTRE, CANOPY_RADIUS, CANOPY_EAVE - 0.14, CANOPY_EAVE, COLORS.skirt, SEGMENTS)
  blob(soup, CAROUSEL_CENTRE, CANOPY_APEX + 0.04, 0.07, 0.07, COLORS.gold, 6)
}

function addHorse(soup: TriangleSoup, angle: number, color: Color, riseOffset: number) {
  const point: UnitPoint = [CAROUSEL_CENTRE[0] + Math.cos(angle) * HORSE_RING_RADIUS, CAROUSEL_CENTRE[1] + Math.sin(angle) * HORSE_RING_RADIUS]
  const space = localSpace(point, (angle * 180) / Math.PI + 90)
  const bodyHeight = 0.5 + riseOffset
  rod(soup, space.position(0, 0, PLATFORM_TOP), space.position(0, 0, CANOPY_EAVE - 0.05), 0.02, COLORS.gold, 4)
  rod(soup, space.position(-0.11, 0, bodyHeight), space.position(0.11, 0, bodyHeight), 0.075, color, 6)
  blob(soup, space.point(0.11, 0), bodyHeight, 0.075, 0.075, color, 6)
  blob(soup, space.point(-0.11, 0), bodyHeight, 0.075, 0.075, color, 6)
  rod(soup, space.position(0.1, 0, bodyHeight + 0.03), space.position(0.17, 0, bodyHeight + 0.22), 0.04, color, 5)
  blob(soup, space.point(0.2, 0), bodyHeight + 0.25, 0.05, 0.055, color, 6)
  rod(soup, space.position(0.1, 0, bodyHeight + 0.06), space.position(0.15, 0, bodyHeight + 0.24), 0.012, COLORS.mane, 3)
  rod(soup, space.position(-0.13, 0, bodyHeight), space.position(-0.18, 0, bodyHeight - 0.14), 0.014, COLORS.mane, 3)
  for (const alongSide of [-1, 1]) {
    for (const acrossSide of [-1, 1])
      rod(
        soup,
        space.position(alongSide * 0.09, acrossSide * 0.03, bodyHeight - 0.03),
        space.position(alongSide * 0.11 + 0.03, acrossSide * 0.035, bodyHeight - 0.2),
        0.013,
        color,
        3,
      )
  }
}

function addHorses(soup: TriangleSoup) {
  for (let horse = 0; horse < HORSE_COUNT; horse++) {
    const angle = (horse / HORSE_COUNT) * Math.PI * 2
    addHorse(soup, angle, COLORS.horses[horse % COLORS.horses.length], (horse % 2) * 0.12)
  }
}

export function addCarousel(parts: PocketParts) {
  asEntity('carousel', () => {
    addPlatformAndDrum(parts.structure)
    addCanopy(parts.structure)
    addHorses(parts.structure)
  })
}
